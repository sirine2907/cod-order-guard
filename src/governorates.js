// The 24 governorates by ISO 3166-2 code, the codes Sahelia's checkout sends.
const GOVERNORATES = {
  TN11: 'Tunis', TN12: 'Ariana', TN13: 'Ben Arous', TN14: 'La Manouba',
  TN21: 'Nabeul', TN22: 'Zaghouan', TN23: 'Bizerte', TN31: 'Béja',
  TN32: 'Jendouba', TN33: 'Le Kef', TN34: 'Siliana', TN41: 'Kairouan',
  TN42: 'Kasserine', TN43: 'Sidi Bouzid', TN51: 'Sousse', TN52: 'Monastir',
  TN53: 'Mahdia', TN61: 'Sfax', TN71: 'Gafsa', TN72: 'Tozeur',
  TN73: 'Kébili', TN81: 'Gabès', TN82: 'Médenine', TN83: 'Tataouine',
};

/** Other shops may send the name itself, so an unknown code is kept as it is. */
function governorateName(code) {
  return GOVERNORATES[code] || String(code || '').trim();
}

module.exports = { governorateName };
