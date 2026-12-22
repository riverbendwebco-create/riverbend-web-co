/* EVERYTHING on the menu lives in this one file. Edit here, nothing else.
   Each drink carries honest flags so nobody mistakes a sample for a confirmed item:
   src:   "seasonal"  = name and flavors came from the Everest brief (availability NOT confirmed by the owner)
          "sample"    = placeholder drink for a category so the demo is complete (NOT a real Everest item)
   price: always a demo ESTIMATE until the owner confirms (priceNote).
   look:  "photo"   = AI concept render (not an Everest photo), file in img/ (Tulip Twist and Reese's are the owner-side mock photos)
   box:   [left, top, right, bottom] of the cup body inside the photo (0 to 1), used to place the builder's ice, boba and flavor animations
   Nothing here states calories, protein, caffeine or health claims. Do not add any without the owner. */
window.EV = {
  shop: {
    name: "Everest Nutrition",
    tag: "Sip Well. Live Well.",
    addr: "1117 16th Ave, Monroe, WI 53566",
    phone: "608-426-6743",
    tel: "+16084266743",
    email: "everestnutrition316@gmail.com",
    site: "https://everestnutritionmonroe.com/",
    fb: "https://www.facebook.com/everestnutrition/",
    map: "https://www.google.com/maps/search/?api=1&query=1117+16th+Ave+Monroe+WI+53566",
    hours: null /* NOT verified. Ask the owner, then fill in as [["Mon","6:30 AM","5:00 PM"], ...] */
  },
  /* Verified highlights for the reviews ribbon. Add real customer quotes to quotes[] only with the shop's okay: { name: "First name", text: "..." } */
  proof: [
    { big: "94%", small: "recommend Everest Nutrition", src: "Facebook, 22 reviews" },
    { big: "22", small: "reviews on Facebook", src: "facebook.com/everestnutrition" },
    { big: "1.6K", small: "followers on Facebook", src: "facebook.com/everestnutrition" },
    { big: "Sip Well. Live Well.", small: "The shop's own slogan", src: "everestnutritionmonroe.com" },
    { big: "Women owned", small: "In Monroe's Main Street Historic District", src: "The Monroe Times" }
  ],
  quotes: [],
  cats: [
    { id: "teas", short: "Teas",   name: "Energizing Teas",   a: "#ff4fa3", b: "#7a2cff", bg: ["#1a0b3d", "#3a1170", "#ff4fa3"], line: "Loaded herbal teas, over ice." },
    { id: "lit", short: "Lit-Teas",    name: "Lit-Teas",          a: "#b6ff3b", b: "#19c3ff", bg: ["#071f2e", "#0c4a63", "#b6ff3b"], line: "The big, bright ones." },
    { id: "shakes", short: "Shakes", name: "Protein Shakes",    a: "#ff8a1f", b: "#ff2e7a", bg: ["#2a0d1c", "#6b1b3f", "#ff8a1f"], line: "Meal replacement shakes, thick and cold." },
    { id: "sodas", short: "Sodas",  name: "Dirty Sodas",       a: "#2ec5ff", b: "#ff4fa3", bg: ["#0a1038", "#1f2f8f", "#2ec5ff"], line: "Soda, flavor shots and cream." },
    { id: "coffee", short: "Coffee", name: "Protein Coffee",    a: "#ffb35a", b: "#8a4b1f", bg: ["#1d1008", "#4a2a14", "#ffb35a"], line: "Coffee with a shake in it." },
    { id: "boba", short: "Boba",   name: "Boba Teas",         a: "#d98bff", b: "#ff6fb1", bg: ["#220a3a", "#5a1c86", "#d98bff"], line: "Tea with tapioca pearls." },
    { id: "kids", short: "Kids",   name: "Kids' Drinks",      a: "#b6ff3b", b: "#ffd23a", bg: ["#0a2a22", "#146b4b", "#b6ff3b"], line: "Smaller drinks for smaller hands." },
    { id: "aloe", short: "Aloe",   name: "Aloe Drinks",       a: "#6cf2c2", b: "#19c3ff", bg: ["#06242b", "#0a5a63", "#6cf2c2"], line: "Light and cooling." },
    { id: "pre", short: "Pre",    name: "Pre-Workout",       a: "#ff5a2e", b: "#ffd23a", bg: ["#2a0a08", "#7a1f10", "#ff5a2e"], line: "Before you move." },
    { id: "post", short: "Post",   name: "Post-Workout",      a: "#3aa0ff", b: "#9b5cff", bg: ["#081030", "#1c2d86", "#3aa0ff"], line: "After you move." }
  ],
  /* demo estimate prices by category (dollars) */
  est: { teas: 7, lit: 9, shakes: 8, sodas: 6, coffee: 7, boba: 7.5, kids: 4, aloe: 5, pre: 7, post: 8 },
  /* add-ons are sample configs until the owner confirms real options */
  addons: [
    { id: "boba",    name: "Add boba",     price: 1 },
    { id: "collagen",name: "Add collagen", price: 2 }
  ],
  /* flavor shots, up to 2 per drink. Sample options and prices until the owner confirms. */
  shots: [
    { id: "strawberry", name: "Strawberry", price: 0.5, c: "#ff3d6e" },
    { id: "peach",      name: "Peach",      price: 0.5, c: "#ff9c4a" },
    { id: "mango",      name: "Mango",      price: 0.5, c: "#ffc61a" },
    { id: "blue",       name: "Blue raspberry", price: 0.5, c: "#2a8cff" },
    { id: "lime",       name: "Lime",       price: 0.5, c: "#7bea3a" },
    { id: "cream",      name: "Vanilla cream", price: 0.75, c: "#fff1dc", cream: true }
  ],
  sizes: [
    { id: "s", name: "Regular", add: 0 },
    { id: "m", name: "Large", add: 1 },
    { id: "l", name: "Extra large", add: 2 }
  ],
  ice: ["Regular ice", "Light ice", "No ice"],
  /* c = liquid colors top to bottom, cream = swirl, fruit = garnish pieces, boba = pearls */
  drinks: [
    /* Dirty sodas (seasonal list from the brief). AI concept photos. */
    { id: "fresh-start", cat: "sodas", name: "Fresh Start", flavors: "Cherry, pineapple", src: "seasonal", look: "photo", img: "img/fresh-start.webp", box: [0.39,0.31,0.86,0.87], c: ["#b3122f", "#7a0b2a"], fruit: ["cherry", "pineapple"] },
    { id: "raspberry-rain", cat: "sodas", name: "Raspberry Rain", flavors: "Raspberry, pink Starburst", src: "seasonal", look: "photo", img: "img/raspberry-rain.webp", box: [0.33,0.3,0.78,0.83], c: ["#ff5a9a", "#d81b60"], cream: true, fruit: ["raspberry"] },
    { id: "citrus-bloom", cat: "sodas", name: "Citrus Bloom", flavors: "Strawberry, orange", src: "seasonal", look: "photo", img: "img/citrus-bloom.webp", box: [0.41,0.3,0.86,0.86], c: ["#ff9a2e", "#e0282f"], fruit: ["orange", "strawberry"] },
    { id: "sunshine-sips", cat: "sodas", name: "Sunshine Sips", flavors: "Gummy worm, mango", src: "seasonal", look: "photo", img: "img/sunshine-sips.webp", box: [0.39,0.31,0.82,0.85], c: ["#ffd23a", "#ffb000"], fruit: ["mango"] },
    { id: "spring-splash", cat: "sodas", name: "Spring Splash", flavors: "Blackberry, blue raspberry, watermelon", src: "seasonal", look: "photo", img: "img/spring-splash.webp", box: [0.3,0.31,0.72,0.85], c: ["#3b0f4a", "#19a7ff", "#ff6fa0"], fruit: ["blackberry", "watermelon"] },
    { id: "coco-lime-cooler", cat: "sodas", name: "Coco-Lime Cooler", flavors: "Lime, coconut, cola", src: "seasonal", look: "photo", img: "img/coco-lime-cooler.webp", box: [0.33,0.34,0.77,0.88], c: ["#2b140c", "#4a2415"], cream: true, fruit: ["lime"] },
    /* Protein shakes (seasonal list from the brief) */
    { id: "cadbury-egg", cat: "shakes", name: "Cadbury Egg", flavors: "Chocolate, marshmallow", src: "seasonal", look: "photo", img: "img/cadbury-egg.webp", box: [0.33,0.33,0.77,0.88], c: ["#5a3020", "#3a1d12"], cream: true, top: "whip" },
    { id: "reeses", cat: "shakes", name: "Reese's", flavors: "Peanut butter, chocolate", src: "seasonal", look: "photo", img: "img/reeses.webp", box: [0.27,0.3,0.75,0.87], c: ["#a8693a", "#4a2a18"], top: "whip" },
    { id: "banana-fresa", cat: "shakes", name: "Banana Fresa", flavors: "Banana, strawberry", src: "seasonal", look: "photo", img: "img/banana-fresa.webp", box: [0.29,0.33,0.74,0.86], c: ["#ffe9a8", "#ff8fa8"], fruit: ["strawberry", "banana"] },
    { id: "caramel-nut-roll", cat: "shakes", name: "Caramel Nut Roll", flavors: "Caramel, nut", src: "seasonal", look: "photo", img: "img/caramel-nut-roll.webp", box: [0.28,0.34,0.75,0.86], c: ["#d89a4a", "#8a5a2a"], top: "whip" },
    /* Energizing teas (seasonal list from the brief) */
    { id: "tulip-twist", cat: "teas", name: "Tulip Twist", flavors: "Peach, strawberry", src: "seasonal", look: "photo", img: "img/tulip-twist.webp", box: [0.27,0.27,0.75,0.74], c: ["#ffb07a", "#ff4f7a"], fruit: ["strawberry", "orange"] },
    { id: "jelly-bean", cat: "teas", name: "Jelly Bean", flavors: "Grape, strawberry, kiwi", src: "seasonal", look: "photo", img: "img/jelly-bean.webp", box: [0.33,0.33,0.77,0.88], c: ["#7a3cff", "#ff4f8a", "#6adf4a"], fruit: ["kiwi", "strawberry"] },
    { id: "bunny-hop", cat: "teas", name: "Bunny Hop", flavors: "Blue Jolly, watermelon", src: "seasonal", look: "photo", img: "img/bunny-hop.webp", box: [0.27,0.33,0.7,0.87], c: ["#2ec5ff", "#ff5a8a"], fruit: ["watermelon"] },
    { id: "easter-elixir", cat: "teas", name: "Easter Elixir", flavors: "Blue Blast, pink Starburst", src: "seasonal", look: "photo", img: "img/easter-elixir.webp", box: [0.27,0.31,0.75,0.86], c: ["#3a7bff", "#ff6fb1"] },
    { id: "cottontail-cooler", cat: "teas", name: "Cottontail Cooler", flavors: "Raspberry, cucumber, lime", src: "seasonal", look: "photo", img: "img/cottontail-cooler.webp", box: [0.27,0.33,0.74,0.85], c: ["#ff7aa0", "#b8f08a"], fruit: ["raspberry", "lime"] },
    { id: "grape-sucker", cat: "teas", name: "Grape Sucker", flavors: "Grape", src: "seasonal", look: "photo", img: "img/grape-sucker.webp", box: [0.38,0.33,0.86,0.86], c: ["#8a3cff", "#4a1a9a"], fruit: ["grape"] },
    /* Sample drinks so every category is complete (NOT confirmed Everest items) */
    { id: "lit-sunrise", cat: "lit", name: "Sunrise Lit-Tea", flavors: "Sample: orange, peach, raspberry", src: "sample", look: "photo", img: "img/lit-sunrise.webp", box: [0.39,0.34,0.84,0.86], c: ["#ffb02e", "#ff4f6a", "#b8174a"], fruit: ["orange"] },
    { id: "lit-lagoon", cat: "lit", name: "Lagoon Lit-Tea", flavors: "Sample: blue raspberry, lemon, lime", src: "sample", look: "photo", img: "img/lit-lagoon.webp", box: [0.33,0.33,0.8,0.87], c: ["#b6ff3b", "#19c3ff", "#2a5cff"], fruit: ["lime"] },
    { id: "protein-coffee", cat: "coffee", name: "Protein Coffee", flavors: "Sample: coffee, vanilla shake", src: "sample", look: "photo", img: "img/protein-coffee.webp", box: [0.28,0.34,0.78,0.87], c: ["#e8c79a", "#5a331a"], cream: true, top: "whip" },
    { id: "mocha-coffee", cat: "coffee", name: "Mocha Protein Coffee", flavors: "Sample: coffee, chocolate shake", src: "sample", look: "photo", img: "img/mocha-coffee.webp", box: [0.28,0.34,0.75,0.87], c: ["#8a5a3a", "#2a140c"], cream: true },
    { id: "boba-blast", cat: "boba", name: "Boba Blast", flavors: "Sample: fruit tea, tapioca pearls", src: "sample", look: "photo", img: "img/boba-blast.webp", box: [0.31,0.33,0.8,0.88], c: ["#ff7ac0", "#b25cff"], boba: true },
    { id: "taro-boba", cat: "boba", name: "Taro Milk Boba", flavors: "Sample: taro, milk tea, pearls", src: "sample", look: "photo", img: "img/taro-boba.webp", box: [0.34,0.34,0.84,0.88], c: ["#d9b3ff", "#9a6adf"], boba: true, cream: true },
    { id: "kids-fuel", cat: "kids", name: "Kids Fuel", flavors: "Sample: berry, small size", src: "sample", look: "photo", img: "img/kids-fuel.webp", box: [0.29,0.33,0.76,0.82], c: ["#ff7aa0", "#7a5cff"], fruit: ["strawberry"] },
    { id: "kids-sunny", cat: "kids", name: "Sunny Kids Cooler", flavors: "Sample: mango, orange, small size", src: "sample", look: "photo", img: "img/kids-sunny.webp", box: [0.37,0.31,0.81,0.84], c: ["#ffd23a", "#ff8a2e"], fruit: ["orange"] },
    { id: "aloe-cool", cat: "aloe", name: "Cucumber Aloe", flavors: "Sample: aloe, cucumber, lime", src: "sample", look: "photo", img: "img/aloe-cool.webp", box: [0.31,0.33,0.8,0.89], c: ["#b8f5d6", "#6cf2c2"], fruit: ["lime"] },
    { id: "aloe-berry", cat: "aloe", name: "Berry Aloe", flavors: "Sample: aloe, mixed berry", src: "sample", look: "photo", img: "img/aloe-berry.webp", box: [0.28,0.3,0.78,0.86], c: ["#ff9ac0", "#9fe8ff"], fruit: ["raspberry"] },
    { id: "pre-spark", cat: "pre", name: "Spark Pre-Workout", flavors: "Sample: tropical punch", src: "sample", look: "photo", img: "img/pre-spark.webp", box: [0.33,0.31,0.84,0.86], c: ["#ff5a2e", "#ffb02e"], fruit: ["orange"] },
    { id: "pre-peak", cat: "pre", name: "Peak Pre-Workout", flavors: "Sample: blue raspberry", src: "sample", look: "photo", img: "img/pre-peak.webp", box: [0.28,0.31,0.75,0.84], c: ["#19a7ff", "#7a3cff"] },
    { id: "post-recover", cat: "post", name: "Recover Shake", flavors: "Sample: vanilla, banana", src: "sample", look: "photo", img: "img/post-recover.webp", box: [0.31,0.38,0.76,0.86], c: ["#fff0c0", "#ffd78a"], fruit: ["banana"], top: "whip" },
    { id: "post-berry", cat: "post", name: "Berry Recover", flavors: "Sample: mixed berry", src: "sample", look: "photo", img: "img/post-berry.webp", box: [0.34,0.36,0.78,0.85], c: ["#ff7aa0", "#8a3c9a"], fruit: ["strawberry", "blackberry"] }
  ]
};
EV.drinks.forEach(function (d) { d.price = EV.est[d.cat]; d.priceNote = "estimate"; });
