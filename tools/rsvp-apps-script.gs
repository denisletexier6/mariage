// Réponses RSVP du site du mariage → cette Google Sheet.
// À coller dans Extensions > Apps Script, puis Déployer > Nouveau déploiement > Application Web
// (Exécuter en tant que : moi ; Qui a accès : Tout le monde).

const COLONNES = ['Date', 'Prénom', 'Nom', 'Présence', 'Accompagné·e', '+1', 'Enfants', 'Moments', 'Régime', 'Email', 'Message'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const feuille = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (feuille.getLastRow() === 0) {
      feuille.appendRow(COLONNES);
      feuille.setFrozenRows(1);
    }
    const d = JSON.parse(e.postData.contents);
    const propre = (v) => String(v || '').slice(0, 2000).replace(/^[=+\-@]/, "'$&");
    feuille.appendRow([
      new Date(), propre(d.prenom), propre(d.nom), propre(d.presence), propre(d.accompagne),
      propre(d.plus1), propre(d.enfants), propre(d.moments), propre(d.regime), propre(d.email), propre(d.message)
    ]);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
