/**
 * French — the project's source language.
 *
 * This file defines the full set of keys: `en.ts` is typed from it, so a key
 * added here causes a compilation error until the English is completed. That
 * is what guarantees that no translation silently goes missing.
 */
export const fr = {
  "app.name": "CrossStitchHelper",
  "app.tagline": "Auto-hébergé",

  "nav.library": "Bibliothèque",
  "nav.libraryShort": "Motifs",
  "nav.track": "Suivi",
  "nav.stats": "Statistiques",
  "nav.statsShort": "Stats",
  "nav.settings": "Réglages",
  "nav.import": "Importer",

  "labels.title": "Labels",
  "labels.placeholder": "Nouveau label (ex. Mini, Animaux)",
  "labels.new": "Nouveau label",
  "labels.add": "Ajouter",
  "labels.addExisting": "Ajouter le label « {label} »",
  "labels.remove": "Retirer le label « {label} »",
  "library.filter": "Filtrer par label",
  "library.filter.all": "Tous",
  "library.filter.empty": "Aucun motif avec ce label.",
  "library.edit": "Modifier",
  "library.edit.name": "Nom du motif",
  "library.edit.save": "Enregistrer",
  "library.title": "Bibliothèque",
  "library.summary": "{count} motifs · {active} en cours",
  "library.sort": "Trier",
  "library.sort.recent": "Activité récente",
  "library.sort.name": "Nom (A → Z)",
  "library.sort.progress": "Avancement",
  "library.sort.label": "Étiquette (A → Z)",
  "library.actions": "Actions pour « {name} »",
  "library.duplicate": "Dupliquer",
  "library.delete": "Supprimer",
  "library.deleteConfirm": "Supprimer « {name} » et toute sa progression ? Cette action est définitive.",
  "library.deleteConfirmAction": "Supprimer définitivement",
  "library.cancel": "Annuler",
  "library.copyName": "{name} (copie)",
  "library.importCta": "Importer un motif",
  "library.patternMeta": "{size} · {colors} couleurs",
  "library.empty": "Aucun motif pour l'instant. Commencez par en importer un.",

  "import.title": "Importer un motif",
  "import.cancel": "Annuler",
  "import.resuming": "Reprise de l'import en cours…",
  "import.step.file": "Fichier",
  "import.step.crop": "Cadrage",
  "import.step.palette": "Palette",
  "import.step.recap": "Récap",
  "import.drop.title": "Déposez le PDF ici",
  "import.drop.hint":
    "PDF, PNG ou JPEG. Le fichier reste sur votre serveur, rien n'est envoyé ailleurs.",
  "import.drop.choose": "Choisir un fichier",
  "import.drop.uploading": "Envoi en cours…",
  "import.drop.error": "Échec de l'envoi : {message}",
  "import.crop.hint":
    "Faites glisser les quatre bords pour ne garder que la grille, puis indiquez ses dimensions en cases.",
  "import.crop.hintDetected":
    "Ce fichier a été reconnu automatiquement : chaque case vient directement de son contenu, pas d'un cadrage. Naviguez entre les pages pour vérifier si besoin.",
  "import.crop.hintDetecting":
    "Analyse automatique en cours… Le cadrage manuel apparaîtra ici si elle ne trouve rien.",
  "import.detection.running": "Analyse automatique en cours… Vous pouvez déjà saisir les dimensions à la main si vous ne voulez pas attendre.",
  "import.detection.title": "Détection automatique : type {type}, confiance {confidence} %",
  "import.detection.hint": "Vérifiez et corrigez si besoin — rien n'est jamais figé.",
  "import.detection.multiPage":
    "Ces dimensions couvrent le motif assemblé depuis les {pageCount} pages du fichier, pas seulement celle affichée ci-dessous.",
  "import.detection.recipeApplied":
    "Cadrage pré-rempli depuis la recette « {label} » (fichier déjà reconnu).",
  "import.crop.page": "Page {page} / {total}",
  "import.crop.help.title": "Le cadrage doit-il être parfait ?",
  "import.crop.help.loose":
    "Non. Le cadre sert à repérer la grille sur le fichier ; ce sont le nombre de colonnes et de lignes indiqué ci-dessous qui définissent les cases que vous peindrez ensuite à la main. Un cadre un peu trop large ou trop serré ne change rien au motif créé.",
  "import.crop.help.seam":
    "Un décalage à l'intérieur de l'image (par exemple deux pages scannées puis recollées, avec une bande qui coupe la grille) n'est pas gênant non plus. Comptez alors les colonnes et les lignes avec les numéros inscrits sur les bords de la grille plutôt qu'en comptant les carreaux : une jointure peut répéter ou cacher une colonne.",
  "import.crop.help.impossible":
    "Le cadre ne peut pas suivre exactement la grille quand l'image est déformée : photo prise de biais, page courbée ou froissée, image trop floue pour distinguer les cases. Un motif réparti sur plusieurs fichiers s'importe fichier par fichier. Dans tous ces cas, vous pouvez quand même peindre le motif à la main, en vous aidant de l'aperçu du fichier ci-dessous.",
  "import.crop.prevPage": "Page précédente",
  "import.crop.nextPage": "Page suivante",
  "import.crop.columns": "Colonnes",
  "import.crop.rows": "Lignes",
  "import.legend.code": "Code",
  "import.legend.name": "Nom du fil",
  "import.legend.symbol": "Sym.",
  "import.legend.replaceSymbol": "Remplacer le symbole du PDF par un symbole au choix",
  "import.legend.restoreSymbol": "Reprendre le symbole du PDF",
  "import.legend.color": "Couleur",
  "import.palette.title": "Palette",
  "import.palette.add": "Ajouter une couleur",
  "import.palette.remove": "Retirer",
  "import.palette.chart": "Nuancier : DMC",
  "import.palette.empty": "Ajoutez au moins une couleur pour commencer à peindre la grille.",
  "import.paint.hint":
    "Choisissez une couleur, puis dessinez une zone sur la grille pour la peindre.",
  "import.paint.hint.backstitch":
    "Touchez un coin de case pour commencer le trait, puis un autre coin pour le finir. Avec la gomme, touchez un trait pour l'effacer.",
  "import.paint.hint.knot":
    "Touchez une case pour y placer un nœud. Avec la gomme, touchez un nœud pour l'effacer.",
  "import.paint.filled": "{filled} / {total} cases peintes",
  "import.paint.uncertainHint":
    "{count} case(s) marquée(s) de ce repère : détection automatique incertaine, à vérifier en priorité.",
  "import.paint.uncertainNext": "Voir la suivante",
  "import.paint.tool.paint": "Peindre",
  "import.paint.tool.pan": "Déplacer",
  "import.paint.stitch": "Type de point",
  "import.paint.stitch.full": "Point complet",
  "import.paint.stitch.full.short": "Complet",
  "import.paint.stitch.half": "Point 1/2",
  "import.paint.stitch.half.short": "1/2",
  "import.paint.stitch.quarter": "Point 1/4",
  "import.paint.stitch.quarter.short": "1/4",
  "import.paint.stitch.three_quarter": "Point 3/4",
  "import.paint.stitch.three_quarter.short": "3/4",
  "import.paint.corner": "Coin du point",
  "import.paint.corner.tl": "Coin en haut à gauche",
  "import.paint.corner.tr": "Coin en haut à droite",
  "import.paint.corner.bl": "Coin en bas à gauche",
  "import.paint.corner.br": "Coin en bas à droite",
  "import.paint.corner.threeQuarterHint":
    "Pour un 3/4 : le coin de sa petite jambe. Le coin opposé reste libre pour un 1/4 d'une autre couleur.",
  "import.paint.stitch.backstitch": "Point arrière",
  "import.paint.stitch.backstitch.short": "Arrière",
  "import.paint.stitch.knot": "Point de nœud",
  "import.paint.stitch.knot.short": "Nœud",
  "import.paint.eraser": "Gomme",
  "import.paint.undo": "Annuler la dernière modification",
  "import.source.title": "Fichier d'origine",
  "import.source.show": "Voir le fichier d'origine",
  "import.source.hide": "Masquer le fichier d'origine",
  "import.source.alt": "Page {page} du fichier importé",
  "import.source.zoomIn": "Zoomer sur le fichier d'origine",
  "import.source.zoomOut": "Dézoomer le fichier d'origine",
  "import.recap.incomplete":
    "Configuration incomplète : dimensions et palette sont nécessaires avant de continuer.",
  "import.recap.name": "Nom du motif",
  "import.recap.fabric": "Toile (fils au pouce)",
  "import.recap.size": "Taille",
  "import.recap.stitches": "Cases peintes",
  "import.recap.colors": "Couleurs",
  "import.recap.saveRecipe": "Enregistrer le cadrage comme recette réutilisable",
  "import.recap.saveRecipe.hint":
    "Un prochain fichier du même éditeur (même gabarit) pourra reprendre automatiquement ce cadrage. Jamais les couleurs ni les dimensions de ce motif.",
  "import.recap.saveRecipe.label": "Nom de la recette (ex. l'éditeur ou la boutique)",
  "import.recap.saveRecipe.error": "Échec de l'enregistrement de la recette : {message}",
  "import.back": "Retour",
  "import.continue": "Continuer",
  "import.finish": "Ajouter et commencer",
  "import.finish.error": "Échec de la création du motif : {message}",

  "track.back": "Retour",
  "track.position": "Ligne {row} · Colonne {col}",
  "track.remaining": "{count} restants",
  "track.colors": "Couleurs",
  "track.zoom.symbols": "Symboles · {size} px/case",
  "track.zoom.blocks": "Blocs · {size} px/case",
  "track.selection": "Zone {cols} × {rows}",
  "track.fillSelection": "Cocher la zone",
  "track.emptySelection": "Décocher la zone",
  "track.dropSelection": "Abandonner la zone",
  "track.filter": "Filtre DMC {dmc}",
  "track.clearFilter": "Retirer le filtre",
  "track.zoomIn": "Zoomer",
  "track.zoomOut": "Dézoomer",
  "track.undo": "Annuler",
  "track.hideDone": "Masquer les cases faites",
  "track.showDone": "Réafficher les cases faites",
  "track.tool.stitch": "Cocher",
  "track.tool.pan": "Déplacer",
  "track.tool.select": "Sélectionner une zone",
  "track.layer.title": "Catégorie de point",
  "track.layer.full": "Point entier",
  "track.layer.half": "Point 1/2",
  "track.layer.quarter": "Point 1/4",
  "track.layer.threeQuarter": "Point 3/4",
  "track.layer.backstitch": "Point arrière",
  "track.layer.knot": "Nœud",
  "track.layer.zoomHint": "Zoomez pour cocher le point arrière et les nœuds",
  "track.drawer.title": "Couleurs du motif",
  "track.drawer.hint": "Touchez une couleur pour la surligner",
  "track.close": "Fermer",
  "track.help.open": "Aide des outils",
  "track.help.title": "À quoi servent les outils",
  "track.help.toolsTitle": "Barre d'outils",
  "track.help.layersTitle": "Catégorie de point (avec l'outil Cocher)",
  "track.help.zoomOut": "Réduire la grille pour voir une plus grande partie du motif.",
  "track.help.zoomIn": "Agrandir la grille. Pincer à deux doigts fait de même.",
  "track.help.undo": "Revenir sur la dernière case cochée ou décochée, plusieurs fois de suite.",
  "track.help.hideDone": "Cacher les cases déjà brodées pour ne voir que ce qui reste. Toucher à nouveau pour les réafficher.",
  "track.help.stitch": "Toucher une case la marque comme brodée ; la toucher encore la décoche. Glisser déplace la grille.",
  "track.help.pan": "Glisser déplace la grille sans jamais rien cocher.",
  "track.help.select": "Tracer un rectangle, puis « Cocher la zone » ou « Décocher la zone ». Avec une couleur filtrée, seule cette couleur est concernée.",
  "track.help.full": "Le toucher d'une case coche son point de croix entier.",
  "track.help.half": "Le toucher d'une case coche son demi-point.",
  "track.help.quarter":
    "Le toucher d'un coin de case coche le quart de point de ce coin.",
  "track.help.threeQuarter":
    "Le toucher d'une case coche son point 3/4 (celui du coin le plus proche s'il y en a plusieurs).",
  "track.help.backstitch": "Coche le trait de point arrière le plus proche du doigt. Zoomez d'abord : inactif quand la grille est trop petite.",
  "track.help.knot": "Coche le nœud le plus proche du doigt. Zoomez d'abord : inactif quand la grille est trop petite.",
  "track.remainingStitches": "{count} points restants · {skeins} écheveaux",
  "track.remainingLabel": "restants",

  "stats.title": "Statistiques",
  "stats.export": "Exporter (.cshp)",
  "stats.progress": "Progression",
  "stats.doneOf": "{done} points brodés sur {total}",
  "stats.remaining": "Points restants",
  "stats.skeins": "Écheveaux restants (est.)",
  "stats.time": "Temps restant (est.)",
  "stats.hours": "{count} h",
  "stats.basis":
    "Base : 1 écheveau ≈ 1 800 points sur toile 14 ct, 420 points brodés par heure.",
  "stats.byColor": "Par couleur",
  "stats.skeinsShort": "{count} éch.",
  "stats.activity": "Activité",

  "settings.title": "Réglages",
  "settings.theme": "Thème",
  "settings.theme.hint": "Le mode sombre baisse aussi la luminosité de la toile.",
  "settings.theme.light": "Clair",
  "settings.theme.dark": "Sombre",
  "settings.theme.system": "Système",
  "settings.language": "Langue",
  "settings.language.hint": "S'applique immédiatement à toute l'interface.",
  "settings.keepAwake": "Garder l'écran allumé pendant la broderie",
  "settings.data": "Données",
  "settings.data.export": "Exporter (.json)",
  "settings.data.restore": "Restaurer une sauvegarde",
  "settings.data.restore.confirm":
    "Restaurer ce fichier remplacera TOUS les motifs, toute la progression et toutes les recettes actuellement sur ce serveur — action irréversible. Continuer ?",
  "settings.data.restore.invalidFile":
    "Ce fichier n'est pas un JSON valide — vérifiez qu'il s'agit bien d'un export CrossStitchHelper.",
  "settings.data.restore.success": "{patterns} motif(s) et {recipes} recette(s) restauré(s).",
  "settings.data.restore.error": "Restauration impossible : {message}",
  "settings.data.autoBackup": "Sauvegarde automatique quotidienne",
  "settings.data.autoBackup.error": "Réglage indisponible hors ligne.",
  "settings.data.erase": "Effacer toutes les données",
  "settings.data.erase.confirm":
    "Effacer définitivement tous les motifs, toute la progression et toutes les recettes de ce serveur — action irréversible. Continuer ?",
  "settings.data.erase.done": "Toutes les données ont été effacées.",
  "settings.dmc.title": "Table DMC",
  "settings.dmc.hint":
    "Ajoutez une couleur manquante, ou choisissez un code existant pour le renommer. Valable pour tous les profils, dans les suggestions de l'étape Palette d'un import.",
  "settings.dmc.code": "Code",
  "settings.dmc.name": "Nom du fil",
  "settings.dmc.colour": "Couleur",
  "settings.dmc.pickColour": "Choisir la couleur",
  "settings.dmc.colourInvalid": "Couleur invalide : utilisez le format #RRGGBB.",
  "settings.dmc.save": "Enregistrer",
  "settings.dmc.clear": "Vider",
  "settings.dmc.saved": "{code} — {name} : enregistré.",
  "settings.dmc.deleted": "{code} : supprimé de la table.",
  "settings.dmc.restored": "{code} : valeurs d'origine rétablies.",
  "settings.dmc.table": "Table DMC, {count} couleurs",
  "settings.dmc.actions": "Actions",
  "settings.dmc.added": "Ajoutée",
  "settings.dmc.changed": "Modifiée",
  "settings.dmc.delete": "Supprimer",
  "settings.dmc.deleteLabel": "Supprimer {code}",
  "settings.dmc.restore": "Rétablir",
  "settings.dmc.restoreLabel": "Rétablir {code}",
  "settings.recipes": "Recettes réutilisables",
  "settings.recipes.hint":
    "Cadrage réutilisé automatiquement sur un prochain fichier du même éditeur — jamais les couleurs ni les dimensions d'un motif.",
  "settings.recipes.empty": "Aucune recette enregistrée pour l'instant.",
  "settings.recipes.usage": "{count} utilisation(s)",
  "settings.recipes.delete": "Supprimer",
  "settings.about":
    "CrossStitchHelper {version} — logiciel libre, auto-hébergé. Aucune donnée ne quitte votre serveur. Ajoutez l'app à l'écran d'accueil pour l'utiliser hors ligne.",

  // --- Profiles (Lot 10, issue #77) -----------------------------------------
  "auth.loading": "Chargement…",
  "auth.unreachable":
    "Serveur injoignable, et aucun profil n'a encore été utilisé sur cet appareil. Vérifiez la connexion puis réessayez.",
  "auth.retry": "Réessayer",
  "auth.who.title": "Qui brode ?",
  "auth.who.password": "Mot de passe de {name}",
  "auth.who.submit": "Entrer",
  "auth.oidc.submit": "Se connecter avec {name}",
  "auth.setup.title": "Bienvenue",
  "auth.setup.intro":
    "Créez le premier profil de cette instance : il sera administrateur et pourra ensuite ajouter les autres. Les motifs déjà présents sur ce serveur lui seront attribués.",
  "auth.setup.submit": "Créer le profil administrateur",

  "account.title": "Mon compte",
  "account.role.admin": "Administrateur",
  "account.role.user": "Utilisateur",
  "account.firstName": "Prénom",
  "account.lastName": "Nom",
  "account.email": "Adresse e-mail",
  "account.password": "Mot de passe",
  "account.password.confirm": "Confirmer le mot de passe",
  "account.password.tooShort": "Le mot de passe doit faire au moins {min} caractères.",
  "account.password.mismatch": "Les deux mots de passe ne correspondent pas.",
  "account.save": "Enregistrer",
  "account.saved": "Modifications enregistrées.",
  "account.password.change": "Changer de mot de passe",
  "account.password.current": "Mot de passe actuel",
  "account.password.new": "Nouveau mot de passe",
  "account.password.submit": "Changer le mot de passe",
  "account.password.changed":
    "Mot de passe changé. Vos autres appareils devront se reconnecter.",

  "profile.menu": "Profil de {name}",
  "profile.account": "Mon compte",
  "profile.switch": "Changer de profil",
  "profile.switch.pending":
    "{count} case(s) cochée(s) n'ont pas encore pu être envoyées au serveur. Elles restent sur cet appareil et partiront à la prochaine connexion de ce profil. Changer de profil quand même ?",

  "profiles.title": "Gestion des profils",
  "profiles.hint":
    "Chaque profil a sa propre bibliothèque, invisible des autres. Il reste toujours au moins un administrateur.",
  "profiles.role": "Rôle",
  "profiles.initialPassword": "Mot de passe initial",
  "profiles.resetPassword": "Nouveau mot de passe (laisser vide pour ne pas le changer)",
  "profiles.create": "Ajouter",
  "profiles.add": "Ajouter un profil",
  "profiles.you": "(vous)",
  "profiles.patternCount": "{count} motif(s)",
  "profiles.edit": "Modifier",
  "profiles.editLabel": "Modifier le profil de {name}",
  "profiles.linked": "compte OpenID relié",
  "profiles.unlink": "Dissocier",
  "profiles.unlinkLabel": "Dissocier le profil de {name} de son compte OpenID",
  "profiles.unlinkConfirm":
    "Dissocier le profil de {name} de son compte OpenID ? Ses appareils seront déconnectés. À la prochaine connexion OpenID, le compte qui a la même adresse e-mail sera relié.",
  "profiles.delete": "Supprimer",
  "profiles.deleteLabel": "Supprimer le profil de {name}",
  "profiles.deleteConfirm":
    "Supprimer le profil de {name} ? Ses {count} motif(s) personnel(s) et leur progression seront supprimés avec lui, définitivement.",

  // --- Shared library (Lot 11, issue #78) -----------------------------------
  "library.tab.mine": "Mes motifs",
  "library.tab.shared": "Partagés",
  "library.tab.badge": "{count} en attente",
  "library.sharedSummary": "{count} motif(s) partagé(s)",
  "library.updateAvailable": "Mise à jour",
  "library.ok": "OK",
  "library.share": "Partager",
  "library.share.confirm":
    "Ajouter une copie de « {name} » à la bibliothèque partagée ? Votre motif et votre progression restent ici.",
  "library.share.submit": "Partager",
  "library.update.hint": "Le motif partagé d'origine a été modifié.",
  "library.update.submit": "Mettre à jour",
  "library.update.newCopyName": "{name} (mis à jour)",
  "library.update.newCopy":
    "Les dimensions ont changé : une nouvelle copie à jour a été ajoutée à votre bibliothèque. Celle-ci garde votre progression.",
  "library.linkedToShared": "Lié à un motif de la bibliothèque partagée.",
  "import.recap.destination": "Ajouter à",
  "import.recap.destination.personal": "Ma bibliothèque",
  "import.recap.destination.shared": "Partagée",
  "import.recap.destination.both": "Les deux",
  "shared.rightsNotice":
    "Ne partagez que des motifs que vous avez le droit de partager : chacun reste responsable de ce qu'il ajoute.",
  "shared.unavailable": "La bibliothèque partagée n'est disponible qu'en ligne.",
  "shared.empty": "Aucun motif partagé pour l'instant.",
  "shared.formerMember": "Un ancien membre",
  "shared.addedBy": "Ajouté par {name}",
  "shared.addedByFormer": "Ajouté par un ancien membre",
  "shared.haveCopy": "Dans ma bibliothèque",
  "shared.haveCopy.hint": "Vous en avez déjà une copie dans votre bibliothèque.",
  "shared.copy": "Copier dans ma bibliothèque",
  "shared.replace": "Remplacer par un de mes motifs",
  "shared.replace.hint":
    "Le contenu (grille et palette) sera remplacé ; le nom reste. Les profils qui en ont une copie seront prévenus.",
  "shared.replace.choose": "Motif de ma bibliothèque",
  "shared.replace.submit": "Remplacer",
  "shared.remove": "Supprimer",
  "shared.remove.confirm":
    "Supprimer « {name} » de la bibliothèque partagée ? Les copies déjà faites restent dans les bibliothèques de chacun.",
  "shared.remove.submit": "Supprimer de la bibliothèque partagée",
  "shared.propose": "Proposer ma version",
  "shared.propose.hint":
    "Un administrateur décidera s'il remplace l'original par votre version. Elle est figée au moment de l'envoi.",
  "shared.propose.choose": "Ma version",
  "shared.propose.submit": "Envoyer la proposition",
  "shared.askRemoval": "Demander la suppression",
  "shared.askRemoval.hint": "Un administrateur décidera de retirer ou non ce motif de la bibliothèque partagée.",
  "shared.askRemoval.submit": "Envoyer la demande",
  "shared.request.message": "Message (facultatif)",
  "shared.request.status.pending": "En attente",
  "shared.request.status.accepted": "Acceptée",
  "shared.request.status.rejected": "Refusée",
  "shared.request.status.cancelled": "Annulée",
  "shared.request.removalLine": "{who} demande la suppression de « {name} ».",
  "shared.request.replacementLine": "{who} propose une nouvelle version de « {name} ».",
  "shared.queue.title": "Demandes en attente ({count})",
  "shared.queue.current": "Actuel",
  "shared.queue.proposed": "Proposé",
  "shared.queue.acceptRemoval": "Supprimer le motif",
  "shared.queue.acceptReplacement": "Remplacer par la proposition",
  "shared.queue.reject": "Refuser",
  "shared.mine.title": "Mes demandes",
  "shared.mine.removal": "Suppression de « {name} »",
  "shared.mine.replacement": "Nouvelle version de « {name} »",
  "shared.mine.cancel": "Annuler",
  "shared.mine.removalPending": "Vous avez demandé sa suppression (en attente).",
  "shared.mine.replacementPending": "Vous avez proposé une nouvelle version (en attente).",
  "shared.noOwnPattern": "Votre bibliothèque ne contient encore aucun motif.",

  "shared.fromSite": "De {name}",
  "shared.target": "Bibliothèque partagée",
  "federation.title": "Sites reliés",
  "federation.hint":
    "Partagez la bibliothèque « Partagés » avec une autre installation de CrossStitchHelper, chez quelqu'un d'autre. Vous n'avez qu'une seule installation ? Cette section ne vous concerne pas.",
  "federation.help.title": "À quoi ça sert ?",
  "federation.help.what":
    "Ici, tous les profils voient déjà la même bibliothèque « Partagés ». Relier deux sites, c'est l'étendre à une autre installation, sur un autre serveur : les profils des deux sites voient les mêmes motifs partagés, peuvent en ajouter et les copier dans leur bibliothèque pour les broder.",
  "federation.help.examples":
    "Par exemple : une amie a sa propre installation chez elle et vous voulez échanger des grilles ; un club de broderie où chaque membre a son serveur et où l'une tient la bibliothèque commune ; deux maisons d'une même famille.",
  "federation.help.private":
    "Ce qui ne quitte jamais votre site : « Mes motifs », votre progression, vos statistiques et vos profils. Seuls les motifs que quelqu'un met volontairement dans « Partagés » sont visibles de l'autre site.",
  "federation.help.how":
    "Comment faire : sur le site qui garde la bibliothèque commune, « Inviter un site » crée un code valable 24 h ; sur l'autre site, « Rejoindre un site » avec ce code. Le site qui invite doit être joignable depuis le serveur de l'autre : le même accès à distance que pour votre téléphone hors de la maison (adresse HTTPS, Tailscale…).",
  "federation.instanceName": "Nom de cette instance (vu par l'autre site)",
  "federation.peer.host": "Nous affichons sa bibliothèque partagée",
  "federation.peer.subscriber": "Affiche notre bibliothèque partagée",
  "federation.peer.trusted": "ses administrateurs peuvent modérer",
  "federation.peer.subscriberStatus": "Il vient chercher les nouveautés de lui-même.",
  "federation.peer.neverSynced": "Pas encore synchronisé.",
  "federation.peer.syncedAt": "Synchronisé le {date}.",
  "federation.peer.leave": "Retirer le lien",
  "federation.peer.leaveLabel": "Retirer le lien avec {name}",
  "federation.peer.leaveConfirm":
    "Retirer le lien avec {name} ? Les motifs partagés venant de l'autre site disparaîtront d'ici ; les copies déjà faites restent dans les bibliothèques de chacun.",
  "federation.invite": "Inviter un site",
  "federation.invite.hint":
    "Pour qu'un autre site affiche la bibliothèque partagée de celui-ci. L'adresse doit être celle par laquelle le serveur de l'autre site joindra celui-ci.",
  "federation.invite.url": "Adresse de ce site",
  "federation.invite.trust": "Les administrateurs du site invité pourront modérer notre bibliothèque",
  "federation.invite.create": "Créer un code d'invitation",
  "federation.invite.code": "Code d'invitation",
  "federation.invite.codeHint": "À coller dans « Rejoindre un site » sur l'autre instance. Valable 24 h, une seule fois.",
  "federation.invite.copy": "Copier le code",
  "federation.invite.pending": "Invitation en attente, valable jusqu'au {date}",
  "federation.invite.withdraw": "Annuler",
  "federation.join": "Rejoindre un site",
  "federation.join.code": "Code d'invitation reçu",
  "federation.join.submit": "Rejoindre",
  "federation.join.done": "Site relié : sa bibliothèque partagée apparaît dans l'onglet « Partagés ».",

  "server.ok": "Serveur joignable",
  "server.unreachable": "Serveur injoignable — les modifications resteront locales.",
  "server.checking": "Connexion au serveur…",

  "demo.notice":
    "Motif de démonstration. L'import réel de fichiers arrivera avec le moteur d'extraction.",

  // --- API errors (translation audit, Lot 8) --------------------------------
  // Translations of the `ApiErrorDetail.code` codes (backend/app/schemas.py) —
  // never a message already composed on the server. `error.unknown` is the
  // fallback if the server returns a code this frontend does not know yet
  // (version skew).
  "error.unknown": "Une erreur est survenue.",
  "error.backup_unexpected_format": "Format de sauvegarde inattendu : {got} (attendu {expected}).",
  "error.backup_unsupported_version":
    "Version de sauvegarde non prise en charge : {got} (cette instance sait lire la version {expected}).",
  "error.import_not_found": "Import introuvable.",
  "error.import_already_committed":
    "Cet import a déjà été validé et ne peut plus être modifié.",
  "error.import_unsupported_file_type":
    "Format non pris en charge : seuls PDF, PNG et JPEG le sont.",
  "error.import_file_too_large": "Fichier trop volumineux (> {max_mb} Mo).",
  "error.import_file_unreadable": "Fichier illisible.",
  "error.import_source_missing": "Fichier source introuvable (import déjà validé ?).",
  "error.import_page_out_of_range": "Page {page} hors limites (1..{count}).",
  "error.import_photo_single_page": "Une photo n'a qu'une seule page.",
  "error.import_config_incomplete":
    "Configuration incomplète : dimensions et palette sont requises.",
  "error.recipe_no_fingerprint":
    "Ce fichier n'a pas d'empreinte réutilisable (format non-PDF, ou analyse échouée).",
  "error.recipe_not_found": "Recette introuvable.",
  "error.pattern_not_found": "Motif introuvable.",
  "error.pattern_grid_not_found": "Grille introuvable pour ce motif.",
  "error.pattern_progress_not_found": "Progression introuvable pour ce motif.",
  "error.pattern_grid_or_progress_not_found": "Grille ou progression introuvable.",
  "error.pattern_progress_index_out_of_range":
    "Index hors limites pour la catégorie « {layer} » : {index} >= {bound}.",
  "error.auth_required": "Session expirée : reconnectez-vous.",
  "error.admin_required": "Réservé aux administrateurs.",
  "error.client_header_missing": "Requête refusée (elle ne vient pas de l'application).",
  "error.login_failed": "Mot de passe incorrect.",
  "error.login_throttled": "Trop d'essais. Réessayez dans {seconds} s.",
  "error.setup_already_done": "Cette instance a déjà un administrateur.",
  "error.email_taken": "Cette adresse e-mail est déjà utilisée par un autre profil.",
  "error.last_admin":
    "Impossible : il doit toujours rester au moins un administrateur. Nommez d'abord un autre administrateur.",
  "error.current_password_wrong": "Le mot de passe actuel est incorrect.",
  "error.user_not_found": "Profil introuvable.",
  "error.oidc_not_configured": "La connexion OpenID n'est pas configurée sur cette instance.",
  "error.oidc_unreachable":
    "Le service de connexion ne répond pas, ou son adresse est mal configurée. Utilisez votre mot de passe.",
  "error.oidc_failed": "La connexion a échoué. Réessayez, ou utilisez votre mot de passe.",
  "error.oidc_expired":
    "Cette connexion a expiré, ou a commencé dans un autre navigateur. Réessayez.",
  "error.oidc_denied": "Connexion annulée.",
  "error.oidc_email_unverified":
    "L'adresse e-mail de ce compte n'est pas vérifiée : impossible de savoir quel profil ouvrir.",
  "error.oidc_unknown_account":
    "Aucun profil n'a l'adresse e-mail de ce compte. Demandez à un administrateur de l'ajouter.",
  "error.oidc_already_linked":
    "Le profil qui a cette adresse e-mail est déjà relié à un autre compte. Un administrateur peut le dissocier.",
  "error.dmc_code_invalid": "Code DMC invalide : lettres et chiffres seulement.",
  "error.dmc_shade_not_found": "Cette couleur n'est plus dans la table.",
  "error.shared_pattern_not_found": "Motif partagé introuvable.",
  "error.pattern_already_shared": "Ce motif est déjà dans la bibliothèque partagée.",
  "error.pattern_has_no_origin": "Ce motif n'est lié à aucun motif partagé.",
  "error.request_already_pending": "Vous avez déjà une demande en attente pour ce motif.",
  "error.request_proposal_missing": "Choisissez la version à proposer.",
  "error.request_not_found": "Demande introuvable.",
  "error.request_already_settled": "Cette demande a déjà été traitée.",
  "error.peer_unreachable": "L'autre site est injoignable pour l'instant.",
  "error.peer_auth_failed": "L'autre site a retiré le lien : invitez de nouveau.",
  "error.peer_auth_required": "Lien entre sites invalide.",
  "error.peer_refused": "L'autre site a refusé la demande.",
  "error.peer_not_found": "Site relié introuvable.",
  "error.peer_not_trusted": "Le site d'origine de ce motif ne laisse pas nos administrateurs le modérer.",
  "error.peer_incompatible": "L'autre site utilise une version incompatible : mettez-le à jour.",
  "error.invitation_invalid": "Code d'invitation invalide ou déjà utilisé.",
  "error.invitation_expired": "Ce code d'invitation a expiré : demandez-en un nouveau.",
  "error.invitation_same_instance": "Ce code a été créé sur cette même instance.",
  "error.fed_pattern_invalid": "Motif reçu illisible.",
  "error.backup_without_admin":
    "Cette sauvegarde ne contient aucun administrateur : la restaurer bloquerait la gestion des profils.",

  // --- Automatic detection warnings (translation audit, Lot 8) --------------
  // Translations of the `DetectionWarning.code` codes (backend/app/schemas.py),
  // shown in the import wizard (ImportScreen.tsx). Parameter names
  // (`{declared_columns}`, `{max_mb}`…) are snake_case: they come as is from
  // the backend (`params: dict[str, ...]`), never renamed along the way.
  "import.warning.unknown": "Un point mérite vérification (détails indisponibles).",

  "import.warning.type_a.missing_full_stitches_legend":
    "Aucune section « Floss Used for Full Stitches » trouvée dans la légende : la palette de couleurs n'a pas pu être reconstruite automatiquement.",
  "import.warning.type_a.unknown_dmc_codes":
    "Code(s) DMC absent(s) de la table de couleurs locale : {codes} — couleur d'affichage approximative utilisée (le code et le nom restent ceux imprimés dans le PDF).",
  "import.warning.type_a.ambiguous_dmc_codes":
    "Code(s) DMC dont le symbole et la couleur de repère sont identiques à une autre ligne de la légende, rendant leurs cases indistinguables : {codes} — cases attribuées à la première ligne correspondante.",
  "import.warning.type_a.axis_numbers_missing_on_page":
    "Page {page} : numéros d'axe introuvables, positionnement approximatif par ordre de lecture plutôt qu'abandon de la page.",
  "import.warning.type_a.dimensions_inferred":
    "Dimensions non annoncées explicitement dans le PDF : déduites de l'étendue de la grille assemblée.",
  "import.warning.type_a.dimensions_mismatch":
    "Les dimensions annoncées par le PDF ({declared_columns}×{declared_rows}) ne correspondent pas exactement à l'étendue reconstruite ({seen_columns}×{seen_rows}) — dimensions annoncées conservées.",
  "import.warning.type_a.unmapped_symbols":
    "{count} symbole(s)/couleur(s) sans correspondance dans la légende ({cells} case(s) concernée(s)) — ajouté(s) à la palette comme « Symbole non reconnu ».",

  "import.warning.type_bc.border_inferred":
    "Bordure de grille non détectée explicitement : dimensions déduites de l'étendue des cases coloriées, potentiellement sous-estimées si le motif ne touche pas les bords de la grille imprimée.",
  "import.warning.type_bc.symbol_page_unusable":
    "Page de symboles détectée mais aucune forme n'a pu être regroupée par case (recalage incertain) : repli sur la couleur seule (type B).",
  "import.warning.type_bc.symbol_recognition_unreliable":
    "Reconnaissance de symboles trop peu fiable sur l'ensemble du fichier (formes trop fragmentées d'une case à l'autre) : repli sur la couleur seule (type B).",
  "import.warning.type_bc.no_symbol_page":
    "Aucune page de symboles exploitable trouvée (densité de tracés vectoriels insuffisante sur toutes les pages candidates) : seule la couleur a pu être extraite automatiquement.",
  "import.warning.type_bc.background_color_excluded":
    "Une couleur de fond couvrant une fraction implausible de la grille ({cells} case(s)) a été écartée automatiquement — probablement un aplat de fond de page plutôt qu'un fil à broder.",
  "import.warning.type_bc.uncertain_dmc_match":
    "Rapprochement DMC incertain (distance perceptuelle élevée) pour {count} couleur(s) — à vérifier à l'étape légende de l'assistant.",
  "import.warning.type_bc.uncertain_cells":
    "{count} case(s) signalée(s) comme incertaine(s) (couleur douteuse et/ou symbole ambigu) — correction manuelle recommandée.",

  "import.warning.type_e.pages_without_axis_numbers":
    "{count} page(s) porteuse(s) d'images de catalogue mais sans numéros d'axe exploitables n'ont pas pu être positionnées et sont ignorées.",
  "import.warning.type_e.overlapping_pages":
    "{count} case(s) où deux pages se recouvrent avec des images différentes — la dernière page traitée l'emporte.",
  "import.warning.type_e.missing_legend":
    "Aucune légende de couleurs DMC reconnue dans le PDF : les images du catalogue restent non identifiées (« Symbole non reconnu »).",
  "import.warning.type_e.dimensions_inferred":
    "Dimensions non annoncées explicitement dans le PDF : déduites de l'étendue des images placées.",
  "import.warning.type_e.dimensions_mismatch":
    "Les dimensions annoncées par le PDF ({declared_columns}×{declared_rows}) ne correspondent pas exactement à l'étendue reconstruite ({seen_columns}×{seen_rows}) — dimensions annoncées conservées.",
  "import.warning.type_e.count_match_ambiguous":
    "{count} image(s) du catalogue n'ont pas pu être rapprochées sans ambiguïté par comptage exact (comptages en doublon) — rapprochement par couleur perceptuelle utilisé en repli, moins fiable.",
  "import.warning.type_e.unmatched_catalog_images":
    "{count} image(s) du catalogue sans ligne de légende correspondante — ajoutée(s) à la palette comme « Symbole non reconnu ».",

  "import.warning.detection.unexpected_failure":
    "Échec inattendu de la détection automatique : {error}",
  "import.warning.detection.manual_config_kept":
    "Configuration déjà modifiée manuellement avant la fin de l'analyse : la proposition automatique n'a pas été appliquée.",
} as const;

export type TranslationKey = keyof typeof fr;
