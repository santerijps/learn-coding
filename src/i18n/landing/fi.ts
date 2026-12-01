/**
 * Finnish strings for the landing page (#/welcome). Every language has this shape (`LandingMessages`).
 */
export const landingFi = {
  pageTitle: 'Koodikoulu: opi koodaamaan kirjoittamalla koodi muistista',
  eyebrow: 'JavaScript · Python · Git · Logiikka',
  heroTitle: 'Älä lue tutoriaalia uudelleen.',
  heroTitleAccent: 'Kirjoita koodi muistista.',
  heroLead:
    'Koodikoulu tekee jokaisesta oppitunnista lyhyitä kirjoitusharjoituksia ja tuo jokaisen takaisin juuri ennen kuin ehtisit unohtaa sen. Kymmenen korttia, muutama minuutti päivässä, ja syntaksi pysyy päässä.',
  ctaStart: 'Aloita ilmaiseksi',
  ctaTry: 'Kokeile ensin yhtä korttia',
  ctaNote: 'Ilmainen · Ei tunnuksia · Toimii selaimessa',

  mockFile: 'kortti 7 / 10',
  mockPassed: (n: number) => `${n}/${n} testiä läpi`,
  mockNext: 'Seuraava kertaus 4 päivän päästä',

  problemTitle: 'Kuulostaako tutulta?',
  problems: [
    { title: 'Tyhjä editori', text: 'Kävit kurssin läpi. Viikkoa myöhemmin avaat tyhjän tiedoston etkä muista, miten silmukka kirjoitetaan.' },
    { title: 'Napauttaminen ei ole kirjoittamista', text: 'Palikoiden raahaaminen ja vaihtoehtojen valitseminen tuntuu edistykseltä, mutta et kirjoittanut riviäkään itse.' },
    { title: 'Lukeminen ei ole muistamista', text: 'Koodi on selvää, kun luet sitä. Sen kirjoittaminen itse, katsomatta, on eri taito.' },
  ],
  problemAnswer: 'Ymmärtäminen ja muistaminen ovat eri asioita. Useimmat sovellukset harjoittavat ensimmäistä. Koodikoulu harjoittaa molempia.',

  featuresEyebrow: 'Mikä tekee siitä erilaisen',
  featuresTitle: 'Rakennettu sen mukaan, miten muisti oikeasti toimii',
  features: [
    {
      icon: '⌨',
      title: 'Kirjoita, älä napauta',
      text: 'Jokaiseen korttiin vastataan kirjoittamalla oikeaa koodia. Ei automaattista täydennystä eikä sulkeiden täydennystä: jokainen merkki tulee omasta muististasi.',
    },
    {
      icon: '↻',
      title: 'Kertaukset ajoitettu muistisi mukaan',
      text: 'FSRS-algoritmi (sama, jota myös Anki käyttää) tuo jokaisen kortin takaisin juuri ennen kuin unohtaisit sen. Helpot kortit harvenevat, vaikeat palaavat useammin.',
    },
    {
      icon: '▶',
      title: 'Koodisi oikeasti ajetaan',
      text: 'Vastaukset tarkistetaan ajamalla ne testitapauksia vasten: JavaScript eristetyssä workerissa, oikea Python WebAssemblyssä. Kirjoita omalla tavallasi, kunhan se toimii.',
    },
    {
      icon: '±',
      title: 'Virheistä tulee toistoja',
      text: 'Meni väärin? Kirjoitat mallivastauksen kerran, ja erot korostetaan. Kortti palaa vielä kierroksen lopussa.',
    },
    {
      icon: '10',
      title: 'Minuutteja, ei tunteja',
      text: 'Kierroksella on aina 10 korttia, ja oppitunnit ovat lyhyitä. Oikeaa harjoitusta mahtuu kahvitaukoon, joka päivä.',
    },
    {
      icon: '0€',
      title: 'Ilmainen, yksityinen, ei tunnuksia',
      text: 'Ei rekisteröitymistä, mainoksia eikä maksumuuria. Edistymisesi pysyy omassa selaimessasi eikä sitä lähetetä minnekään.',
    },
  ],

  tryEyebrow: 'Kokeile heti',
  tryTitle: 'Yksi kortti. Puoli minuuttia. Ei rekisteröitymistä.',
  tryLead: 'Juuri tältä harjoittelu näyttää. Valitse aihe, kirjoita vastaus ja paina Tarkista.',
  tryTabsLabel: 'Esimerkkikortti',
  tryCorrect: 'Oikein! Koodisi läpäisi kaikki testit.',
  tryCorrectMore: (n: number) => `Tämä oli yksi kortti. Kurssilla odottaa ${n} lisää.`,
  tryWrong: 'Ei ihan. Sovelluksessa kirjoittaisit nyt mallivastauksen kerran, jotta se jää mieleen:',
  tryAgain: 'Yritä uudelleen',
  tryShowAnswer: 'Näytä vastaus',
  tryNote: 'Tämä esimerkki ei tallenna mitään eikä vaikuta edistymiseesi.',

  stepsTitle: 'Näin se toimii',
  steps: [
    { title: 'Lue lyhyt oppitunti', text: 'Muutaman minuutin teoria esimerkkeineen ja nopeat tarkistukset: monivalinta, täydennä puuttuva, etsi bugi.' },
    { title: 'Kirjoita kortit muistista', text: 'Oppitunnin kortit siirtyvät pakkaasi. Kirjoitat jokaisen ratkaisun itse ja näet testit, jotka sen pitää läpäistä.' },
    { title: 'Palaa, kun on kertauksen aika', text: 'Sovellus ajoittaa jokaisen kortin puolestasi. Avaa se, tee 10 kortin kierros, ja päivän harjoitus on tehty.' },
  ],

  compareTitle: 'Koodikoulu verrattuna tavallisiin oppimissovelluksiin',
  compareFeature: 'Ominaisuus',
  compareUs: 'Koodikoulu',
  compareThem: 'Tavallinen sovellus',
  compareRows: [
    { label: 'Miten harjoittelet', us: 'Kirjoitat kokonaisia ratkaisuja muistista', them: 'Napautat palikoita, valitset vaihtoehtoja' },
    { label: 'Oppitunnin jälkeen', us: 'Kortti palaa juuri ennen kuin unohtaisit', them: 'Tehdään kerran, harvoin palataan' },
    { label: 'Vastausten tarkistus', us: 'Koodisi ajetaan testejä vasten', them: 'Tekstiä verrataan yhteen vastaukseen' },
    { label: 'Kun menee väärin', us: 'Kirjoitat sen uudelleen, erot korostettuina', them: 'Näyttää vastauksen ja jatkaa' },
    { label: 'Git ja komentorivi', us: 'Oma kurssi, mukana', them: 'Usein puuttuu tai maksaa erikseen' },
    { label: 'Hinta', us: 'Ilmainen. Ei mainoksia, ei tunnuksia', them: 'Tilaus, mainoksia tai maksumuuri' },
  ],

  tracksTitle: 'Valitse ensimmäinen kurssisi',
  tracksLead: 'Jokainen kurssi alkaa nollasta. Ohjelmointikurssien oppitunti 0 neuvoo työkalujen asennuksen Windowsille ja Macille, eikä logiikan kurssi tarvitse työkaluja lainkaan.',
  trackStats: (lessons: number, cards: number) => `${lessons} oppituntia · ${cards} harjoitusta`,
  trackCta: (title: string) => `Aloita ${title}`,

  statLessons: 'oppituntia',
  statExercises: 'kirjoitusharjoitusta',
  statLanguages: 'kieltä: suomi ja englanti',
  statPrice: 'euroa maksettavaa. Ei tunnuksia, ei mainoksia',

  teachersTitle: 'Opetatko ryhmää?',
  teachersText:
    'Oppilas voi ladata koko vastaushistoriansa tiedostona yhdellä napilla: jokainen yritys, siihen kulunut aika ja käytettiinkö vihjettä. Näet tarkalleen, mitkä harjoitukset tuottavat vaikeuksia.',

  faqTitle: 'Kysymyksiä',
  faq: [
    { q: 'Onko se oikeasti ilmainen?', a: 'On. Ei tunnuksia, ei kokeilujaksoa eikä mainoksia. Koodikoulu on staattinen verkkosivu, joten maksettavaa ei ole.' },
    {
      q: 'En ole koskaan koodannut. Sopiiko tämä minulle?',
      a: 'Sopii. Jokainen kurssi alkaa työkalujen asentamisesta ja ensimmäisen ohjelman ajamisesta, ja jokainen oppitunti käyttää vain sitä, mitä aiemmat ovat opettaneet.',
    },
    {
      q: 'Pitääkö minun asentaa jotain?',
      a: 'Ei. Harjoittelu ja koodin tarkistus toimivat kokonaan selaimessa. Oppitunti 0 neuvoo Node.js:n, Pythonin tai Gitin asennuksen, kun haluat koodata myös omalla koneellasi.',
    },
    {
      q: 'Mihin edistymiseni tallennetaan?',
      a: 'Selaimeesi, tälle laitteelle. Mitään ei lähetetä palvelimelle. Selaimen sivustotietojen tyhjentäminen nollaa sen.',
    },
    { q: 'Paljonko tähän menee aikaa?', a: 'Kierroksella on 10 korttia, ja se vie yleensä muutaman minuutin. Yksi tai kaksi kierrosta päivässä riittää pitämään kaiken tuoreena.' },
    {
      q: 'Miksi automaattista täydennystä ei ole?',
      a: 'Koska muistaminen on koko juttu. Kun kirjoitat jokaisen sulkeen ja avainsanan itse, osaat kirjoittaa koodia katsomatta mallia.',
    },
  ],

  finalTitle: 'Seuraavat kymmenen minuuttia voivat olla ensimmäinen kierroksesi.',
  finalLead: 'Ei rekisteröitymistä, ei asennettavaa. Avaa oppitunti ja ala kirjoittaa.',
  finalCta: 'Aloita ilmaiseksi',
}

export type LandingMessages = typeof landingFi
