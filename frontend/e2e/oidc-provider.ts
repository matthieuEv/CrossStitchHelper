import { createHash, createSign, generateKeyPairSync, randomUUID } from "node:crypto";
import { createServer, type Server, type ServerResponse } from "node:http";

/**
 * A minimal OpenID Connect provider for `issue-94-openid-login.spec.ts`: real
 * discovery, PKCE check and RS256 signature, and a login page made of two
 * links. Nothing outside this machine is ever called.
 *
 * The instance's *server* and the *browser* reach it at two addresses
 * (`issuer`: from the container; `browserUrl`: from here), which is allowed:
 * the discovery document says where each endpoint is.
 */
export interface OidcAccount {
  sub: string;
  email: string;
  email_verified: boolean;
}

export class OidcProvider {
  /** Who "Continue" logs in. */
  account: OidcAccount = { sub: "", email: "", email_verified: true };

  private readonly keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
  private readonly codes = new Map<string, URLSearchParams>();
  private readonly server: Server;

  constructor(
    private readonly issuer: string,
    private readonly browserUrl: string,
    private readonly clientId: string,
  ) {
    this.server = createServer((request, response) => {
      const url = new URL(request.url ?? "/", browserUrl);
      let body = "";
      request.on("data", (chunk: Buffer) => (body += chunk.toString()));
      request.on("end", () => this.answer(url, new URLSearchParams(body), response));
    });
  }

  listen(port: number): Promise<void> {
    // Every interface: the instance reaches it from its container.
    return new Promise((resolve, reject) => {
      this.server.once("error", reject);
      this.server.listen(port, "0.0.0.0", resolve);
    });
  }

  close(): Promise<void> {
    this.server.closeAllConnections();
    return new Promise((resolve) => this.server.close(() => resolve()));
  }

  private answer(url: URL, form: URLSearchParams, response: ServerResponse): void {
    const json = (status: number, content: unknown): void => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(content));
    };
    switch (url.pathname) {
      case "/.well-known/openid-configuration":
        return json(200, {
          issuer: this.issuer,
          authorization_endpoint: `${this.browserUrl}/authorize`,
          token_endpoint: `${this.issuer}/token`,
          jwks_uri: `${this.issuer}/jwks`,
        });
      case "/jwks":
        return json(200, {
          keys: [{ ...this.keys.publicKey.export({ format: "jwk" }), kid: "e2e", use: "sig" }],
        });
      case "/authorize": {
        const code = randomUUID();
        this.codes.set(code, url.searchParams);
        const back = (params: Record<string, string>): string =>
          `${url.searchParams.get("redirect_uri")}?${new URLSearchParams({
            ...params,
            state: url.searchParams.get("state") ?? "",
          }).toString()}`.replaceAll("&", "&amp;");
        response.writeHead(200, { "Content-Type": "text/html" });
        response.end(
          `<h1>Test provider</h1><p><a href="${back({ code })}">Continue</a></p>` +
            `<p><a href="${back({ error: "access_denied" })}">Cancel</a></p>`,
        );
        return;
      }
      case "/token": {
        const code = form.get("code") ?? "";
        const asked = this.codes.get(code);
        this.codes.delete(code);
        const challenge = createHash("sha256")
          .update(form.get("code_verifier") ?? "")
          .digest("base64url");
        if (asked === undefined || asked.get("code_challenge") !== challenge) {
          return json(400, { error: "invalid_grant" });
        }
        const now = Math.floor(Date.now() / 1000);
        return json(200, {
          access_token: randomUUID(),
          token_type: "Bearer",
          id_token: this.sign({
            iss: this.issuer,
            aud: this.clientId,
            iat: now,
            exp: now + 300,
            nonce: asked.get("nonce"),
            ...this.account,
          }),
        });
      }
      default:
        return json(404, {});
    }
  }

  private sign(claims: object): string {
    const encode = (part: object): string => Buffer.from(JSON.stringify(part)).toString("base64url");
    const content = `${encode({ alg: "RS256", kid: "e2e", typ: "JWT" })}.${encode(claims)}`;
    const signature = createSign("RSA-SHA256").update(content).sign(this.keys.privateKey);
    return `${content}.${signature.toString("base64url")}`;
  }
}
