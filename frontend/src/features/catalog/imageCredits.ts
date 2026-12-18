/**
 * Where each product image comes from: the publisher's own site or official store.
 * Images live in frontend/public/img/<sku>.webp (resized to 800x800 for the catalogue)
 * and are used only for this private course project. Shown under the image on the product page.
 */
export interface ImageCredit {
  source: string
  url: string
}

const IMAGE_CREDITS: Record<string, ImageCredit> = {
  g001: { source: 'Catan Studio', url: 'https://www.catan.com/catan' },
  g002: {
    source: 'Asmodee store',
    url: 'https://store.asmodee.com/products/ticket-to-ride-refresh',
  },
  g003: { source: 'Asmodee store', url: 'https://store.asmodee.com/products/carcassonne' },
  g004: { source: 'Asmodee store', url: 'https://store.asmodee.com/products/pandemic' },
  g005: { source: 'Stonemaier Games', url: 'https://stonemaiergames.com/games/wingspan/' },
  g006: { source: 'Asmodee store', url: 'https://store.asmodee.com/products/azul' },
  g007: {
    source: 'Asmodee store',
    url: 'https://store.asmodee.com/products/7-wonders-new-edition',
  },
  g008: { source: 'Czech Games Edition', url: 'https://www.czechgames.com/en/codenames/' },
  g009: { source: 'Asmodee store', url: 'https://store.asmodee.com/products/dixit-2021-refresh' },
  g010: { source: 'Asmodee store', url: 'https://store.asmodee.com/products/splendor' },
  g011: { source: 'Asmodee store', url: 'https://store.asmodee.com/products/7-wonders-duel' },
  g012: {
    source: 'Asmodee store',
    url: 'https://store.asmodee.com/products/patchwork-revised-edition',
  },
  g013: { source: 'Asmodee store', url: 'https://store.asmodee.com/products/jaipur' },
  g014: {
    source: 'Exploding Kittens',
    url: 'https://www.explodingkittens.com/products/exploding-kittens-original-edition',
  },
  g015: {
    source: 'Asmodee store',
    url: 'https://store.asmodee.com/products/love-letter-classic-eco-box',
  },
  g016: { source: 'Gamewright', url: 'https://gamewright.com/product/Sushi-Go' },
  g017: {
    source: 'Cards Against Humanity',
    url: 'https://www.cardsagainsthumanity.com/products/cards-against-humanity',
  },
  g018: { source: 'Gamewright', url: 'https://gamewright.com/product/Forbidden-Island' },
  g019: {
    source: 'Cephalofair Games',
    url: 'https://cephalofair.com/products/gloomhaven-jaws-of-the-lion',
  },
  g020: { source: 'FryxGames', url: 'https://www.fryxgames.se/games/terraforming-mars/' },
  g021: { source: 'Stonemaier Games', url: 'https://stonemaiergames.com/games/scythe/' },
  g022: {
    source: 'Asmodee UK store',
    url: 'https://www.asmodee.co.uk/products/repjoen01-just-one-refresh',
  },
  g023: { source: 'Pandasaurus Games', url: 'https://pandasaurusgames.com/products/the-mind' },
  g024: { source: 'Mattel', url: 'https://shop.mattel.com/products/uno-card-game-42003' },
  g025: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/monopoly-game/7EABAF97-5056-9047-F577-8F4663C79E75',
  },
  g026: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/scrabble-board-game-classic-word-game-for-kids-ages-8-and-up-fun-family-game-for-2-4-players-the-classic-crossword-game/5160FAAF-E466-4934-A6AB-A0607AFA1747',
  },
  g027: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/clue-board-game-mystery-games-for-2-6-players-family-games-for-kids-ages-8-and-up/583FB230-960B-494A-A313-38CDF7C1ED79',
  },
  g028: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/risk-game/2C7C6F52-5056-9047-F5DD-EB8AC273BA4C',
  },
  g029: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/trivial-pursuit-game-classic-edition/84F22523-5056-9047-F54B-FDCC568E1CAE',
  },
  g030: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/classic-jenga/2622533E-5056-9047-F5C4-A77AA2A86686',
  },
  g031: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/battleship-classic-board-game-strategy-game-for-kids-ages-7-and-up-fun-kids-game-for-2-players/54D1C85E-CFBE-4625-9A9E-53C36F4D136C',
  },
  g032: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/the-classic-game-of-connect-4/80FB5BCA-5056-9047-F5F4-5EB5DF88DAF4',
  },
  g033: {
    source: 'Hasbro',
    url: 'https://consumercare.hasbro.com/en-us/product/yahtzee-classic/8F0B984E-6D40-1014-8BF0-9EFBF894F9D4',
  },
  g034: { source: 'Mattel', url: 'https://shop.mattel.com/products/pictionary-dkd47' },
  g035: { source: 'Asmodee UK store', url: 'https://asmodee.co.uk/products/hpggsuh2600-everdell' },
  g036: { source: 'Asmodee UK store', url: 'https://www.asmodee.co.uk/products/aeg7098-cascadia' },
  g037: {
    source: 'Asmodee UK store',
    url: 'https://www.asmodee.co.uk/products/csgkingdomre-kingdomino-uk-refresh',
  },
  g038: { source: 'IELLO', url: 'https://iello.com/games/king-of-tokyo/' },
  g039: { source: 'CMYK', url: 'https://www.cmyk.games/products/wavelength' },
  g040: { source: 'Asmodee UK store', url: 'https://asmodee.co.uk/products/ibccou1a-coup' },
}

/** The credit for a product's image, or undefined (e.g. a product added later without one). */
export const imageCredit = (sku: string): ImageCredit | undefined => IMAGE_CREDITS[sku]
