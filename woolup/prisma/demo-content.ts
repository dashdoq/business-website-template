/** Invented makers and pieces for demonstrations. Nobody here exists. */
export const PASSWORD = "knit-one-purl-two";

export type DemoProduct = {
  image: string; title: string; category: string; price: number; colors: string[]; materials: [string, number][]; yarn?: string;
  care: string[]; sizes: [string, string, number][]; unique?: boolean; toOrder?: boolean; custom?: boolean; days?: number;
  description: string; story?: string; safety?: string; featured?: boolean;
};
export type DemoMaker = {
  key: string; name: string; shop: string; country: string; city: string; tagline: string; story: string; years: number;
  trader?: boolean; founding?: boolean; verified?: boolean; featured?: boolean; cover: string; avatar: string; sales: number; home: number; abroad: number; products: DemoProduct[];
};

const gentle = ["hand-wash", "dry-flat", "do-not-tumble"];
const everyday = ["wool-cycle", "dry-flat", "do-not-tumble"];

export const MAKERS: DemoMaker[] = [
  {
    key: "liis", name: "Liis Tamm", shop: "Liis from the coast", country: "EE", city: "Haapsalu", years: 41, founding: true, verified: true, featured: true, sales: 28, home: 390, abroad: 890,
    tagline: "Colourwork the way my grandmother charted it", cover: "/images/texture-colourwork.webp", avatar: "/images/demo/star-mittens-detail.webp",
    story: "My grandmother kept her mitten patterns on squared paper in a biscuit tin. When she died, nobody wanted the tin, so I took it. I was nineteen and couldn't knit a straight row.\n\nIt took me two winters to finish the first pair. Now I've worked through the whole tin, and started adding pages of my own. I knit by the window that looks out over the bay, mostly in the mornings.",
    products: [
      { image: "star-mittens", title: "Star mittens in charcoal and cream", category: "gloves-mittens", price: 5400, colors: ["charcoal", "natural"], materials: [["wool", 100]], yarn: "Undyed Estonian sheep's wool", care: gentle, sizes: [["S", "Hand circumference 18", 2], ["M", "Hand circumference 20", 3], ["L", "Hand circumference 22", 1]], custom: true, days: 7, featured: true, description: "Two layers of yarn in every stitch, so the wind stays out. The pattern covers the whole hand, thumb included. They feel firm at first and soften after a few days of wear.", story: "Page eleven in my grandmother's tin. She had written “for Juhan, winter 1961” in the corner. Nobody in the family knows who Juhan was." },
      { image: "yoke-sweater", title: "Cream sweater with a berry yoke", category: "sweaters", price: 24500, colors: ["natural", "terracotta", "green"], materials: [["wool", 80], ["alpaca", 20]], care: gentle, sizes: [["M", "Chest 102, length 64, sleeve 47", 1]], unique: true, featured: true, description: "Knitted from the top down in one piece, so there isn't a single seam. The yoke has rowan berries and leaves. A relaxed fit that leaves room for a shirt underneath.", story: "I started the yoke in September, when the rowan outside my window was so full of berries that the branches hung down. By the time I reached the cuffs it was bare." },
      { image: "pompom-beanie", title: "Zigzag beanie with a big pompom", category: "hats-beanies", price: 4200, colors: ["terracotta", "natural"], materials: [["merino", 100]], care: gentle, sizes: [["One size", "Fits a head of 54 to 60", 4]], days: 3, description: "A cheerful hat with a folded brim that keeps your ears warm twice over. The pompom is sewn on with a button inside, so you can take it off before washing." },
    ],
  },
  {
    key: "marta", name: "Marta Oliveira", shop: "Marta Oliveira Malhas", country: "PT", city: "Covilhã", years: 26, trader: true, verified: true, featured: true, sales: 16, home: 450, abroad: 950,
    tagline: "Mountain wool, slow cables", cover: "/images/making.webp", avatar: "/images/demo/cable-sweater-detail.webp",
    story: "Covilhã used to be a town of wool mills. Most closed when I was a girl. My father worked in one of the last, and he taught me to judge a fleece with my eyes closed.\n\nI buy from three shepherds in the Serra da Estrela and have the wool spun an hour from here. Four months of the year I knit; the rest I'm the bookkeeper of the school.",
    products: [
      { image: "cable-sweater", title: "Fisherman's sweater with deep cables", category: "sweaters", price: 28900, colors: ["natural", "beige"], materials: [["wool", 100]], yarn: "Bordaleira wool from the Serra da Estrela", care: gentle, sizes: [["S", "Chest 96, length 63, sleeve 46", 2], ["M", "Chest 104, length 66, sleeve 48", 2], ["L", "Chest 112, length 69, sleeve 50", 1], ["XL", "Chest 120, length 71, sleeve 51", 1]], toOrder: true, custom: true, days: 28, featured: true, description: "A heavy sweater for people who are outside a lot. The cables run all the way from the hem into the high collar. The wool still has a little of its natural fat, which makes it shrug off drizzle.", story: "One sweater takes the fleece of about two sheep and some fifty hours. I knit the sleeves first, because by then the hard part is behind me and I can listen to the radio." },
      { image: "cable-blanket", title: "Blue-grey cable blanket", category: "blankets", price: 31000, colors: ["blue", "grey"], materials: [["wool", 70], ["merino", 30]], care: gentle, sizes: [["One size", "130 by 170", 1]], unique: true, description: "Big enough for two on a sofa, heavy enough to feel like company. Six wide cables with moss stitch in between and a firm border that doesn't curl." },
      { image: "cable-headband", title: "Plum headband with a braid", category: "accessories", price: 2600, colors: ["purple"], materials: [["merino", 100]], care: everyday, sizes: [["One size", "Fits a head of 53 to 59", 6]], days: 3, description: "For ears that get cold and hair that doesn't like hats. Lined on the inside with a thin rib, so it stays in place on a bicycle." },
    ],
  },
  {
    key: "aoife", name: "Aoife Brennan", shop: "Slow Row", country: "IE", city: "Clifden", years: 12, founding: true, featured: true, sales: 7, home: 500, abroad: 1100,
    tagline: "Cardigans with room for a life in them", cover: "/images/texture-stockinette.webp", avatar: "/images/demo/moss-cardigan-detail.webp",
    story: "I was a nurse for thirty years and knitted on night shifts to stay awake. Every colleague who had a baby got a hat. When I retired, someone counted: there were over two hundred.\n\nNow I make bigger things. I like cardigans best, because you can see people's whole posture change when they pull one around themselves.",
    products: [
      { image: "moss-cardigan", title: "Garter stitch cardigan in moss green", category: "cardigans", price: 19800, colors: ["green"], materials: [["lambswool", 100]], care: gentle, sizes: [["M", "Chest 108, length 67, sleeve 46", 1], ["L", "Chest 116, length 70, sleeve 48", 1]], custom: true, days: 14, featured: true, description: "A cardigan for the back of your chair. The garter stitch gives it a springy thickness that doesn't bag at the elbows. Five wooden buttons and two spares sewn inside.", story: "The colour is the bog behind our house in April, before the grass takes over. I sent the mill a jar of moss to match." },
      { image: "rust-cardigan", title: "Marled cardigan in rust", category: "cardigans", price: 21500, colors: ["terracotta", "brown"], materials: [["wool", 90], ["mohair", 10]], care: gentle, sizes: [["S", "Chest 98, length 62, sleeve 45", 1]], unique: true, description: "Two strands knitted together, one rust and one brown, so the colour changes as you move. The mohair adds a soft halo. Slightly tapered at the waist." },
      { image: "garter-scarf", title: "Long garter scarf in ochre", category: "scarves", price: 6800, colors: ["yellow"], materials: [["lambswool", 100]], care: gentle, sizes: [["One size", "24 by 210, plus fringe", 3]], days: 7, description: "Long enough to go around three times. It looks the same on both sides, so there's no wrong way to throw it on in the morning." },
    ],
  },
  {
    key: "anneke", name: "Anneke de Wit", shop: "Sokkenla", country: "NL", city: "Deventer", years: 35, sales: 11, home: 425, abroad: 850,
    tagline: "Socks that are meant to be worn out", cover: "/images/making.webp", avatar: "/images/demo/house-socks-detail.webp",
    story: "“Sokkenla” means sock drawer. Mine has been full since 1989, so I had to start giving them away.\n\nI knit on the train to work, there and back, one sock a week. If you wear through a heel, send them back and I'll knit a new one for the price of the post.",
    products: [
      { image: "house-socks", title: "House socks in oatmeal grey", category: "socks", price: 3400, colors: ["grey", "yellow", "natural"], materials: [["wool", 75], ["polyamide", 25]], care: everyday, sizes: [["EU 36–38", "Foot length 23 to 24", 4], ["EU 39–41", "Foot length 25 to 26", 5], ["EU 42–44", "Foot length 27 to 28", 3]], days: 7, custom: true, description: "Thick socks for cold floors. The heels and toes are reinforced and in a different colour, so they're easy to find and easy to mend." },
      { image: "forest-socks", title: "Forest socks with terracotta heels", category: "socks", price: 3800, colors: ["green", "natural", "terracotta"], materials: [["merino", 75], ["polyamide", 25]], care: everyday, sizes: [["EU 39–41", "Foot length 25 to 26", 2], ["EU 42–44", "Foot length 27 to 28", 2], ["EU 45–47", "Foot length 29 to 30", 1]], days: 7, featured: true, description: "Colourwork on the leg and foot, with the loose strands caught on the inside so your toes don't get tangled. For hiking boots and for sofas.", story: "I designed these after a walk in the Sallandse Heuvelrug with a group of school friends. We got lost and saw that same row of larches three times." },
      { image: "rib-beanie", title: "Ribbed beanie in charcoal", category: "hats-beanies", price: 3200, colors: ["charcoal"], materials: [["merino", 100]], care: everyday, sizes: [["One size", "Fits a head of 55 to 61", 0]], unique: true, description: "No pattern, no pompom, just a very good hat. Two by two rib with a deep fold." },
    ],
  },
  {
    key: "chiara", name: "Chiara Fontana", shop: "Piccola Maglia", country: "IT", city: "Biella", years: 9, trader: true, sales: 9, home: 490, abroad: 1050,
    tagline: "Small clothes for new people", cover: "/images/texture-stockinette.webp", avatar: "/images/demo/baby-hat-detail.webp",
    story: "When my daughter was born, every knitted thing we were given itched. I live in Biella, where some of the finest yarn in the world is spun, and it seemed silly.\n\nSo I learned. I only use superwash merino that I would put against my own child's neck. Everything is washed once before it leaves the house.",
    products: [
      { image: "baby-cardigan", title: "Baby cardigan with tiny seeds", category: "baby", price: 6900, colors: ["natural", "green"], materials: [["merino", 100]], yarn: "Superwash merino from Biella", care: everyday, sizes: [["0–3 months", "Chest 48, length 25", 2], ["3–6 months", "Chest 51, length 28", 2], ["6–12 months", "Chest 54, length 31", 1]], days: 14, featured: true, description: "A soft cardigan that opens all the way, so nothing has to go over the head. The cuffs fold back and give you a few extra months.", safety: "For babies up to 12 months. The buttons are sewn on with doubled thread and pull-tested by hand; check them before every wear. No cords or ribbons.", story: "The pattern is called “semi”. It was the first one I designed myself, on the back of a vaccination card in the waiting room." },
      { image: "baby-hat", title: "Sage baby hat", category: "baby", price: 2900, colors: ["green", "natural"], materials: [["merino", 100]], care: everyday, sizes: [["0–3 months", "Head 36 to 40", 3], ["3–6 months", "Head 40 to 44", 2]], days: 3, description: "A light hat with a soft rib that doesn't leave marks on the forehead.", safety: "For babies up to 6 months. The pompom is stitched through the crown and knotted inside. Take the hat off when the baby sleeps." },
      { image: "tulip-blanket", title: "Tulip blanket in cream and terracotta", category: "blankets", price: 17500, colors: ["natural", "terracotta"], materials: [["merino", 60], ["cotton", 40]], care: everyday, sizes: [["One size", "90 by 110", 1]], unique: true, description: "Rows of tulips, knitted double so both sides look finished. The size of a cot, and later of a lap." },
    ],
  },
  {
    key: "jan", name: "Jan Kowalczyk", shop: "Jan knits", country: "PL", city: "Zakopane", years: 5, founding: true, sales: 4, home: 350, abroad: 790,
    tagline: "A carpenter who took up a softer material", cover: "/images/texture-colourwork.webp", avatar: "/images/demo/striped-sweater-detail.webp",
    story: "I build staircases. In 2020 there were no staircases to build, and my wife left her needles on the table. I thought: it's just joinery with string.\n\nIt isn't. But I like that you can undo a mistake, which you can't do with oak.",
    products: [
      { image: "striped-sweater", title: "Navy sweater with cream stripes", category: "sweaters", price: 18900, colors: ["blue", "natural"], materials: [["wool", 100]], care: gentle, sizes: [["L", "Chest 114, length 70, sleeve 50", 1], ["XL", "Chest 122, length 72, sleeve 51", 1]], custom: true, days: 28, description: "Straight, sturdy and measured twice. The stripes line up at the side seams, because I couldn't sleep if they didn't." },
      { image: "striped-scarf", title: "Four-colour striped scarf", category: "scarves", price: 5900, colors: ["multicolour", "terracotta", "green"], materials: [["wool", 100]], care: gentle, sizes: [["One size", "22 by 180, plus fringe", 2]], days: 7, featured: true, description: "Made from what's left over after the bigger pieces, so the next one will look a little different. Knitted as a tube: double thick and no visible ends." },
      { image: "plain-mittens", title: "Simple mittens in dusty pink", category: "gloves-mittens", price: 3600, colors: ["pink"], materials: [["wool", 80], ["alpaca", 20]], care: gentle, sizes: [["S", "Hand circumference 18", 2], ["M", "Hand circumference 20", 2]], days: 7, description: "My daughter asked for mittens without “anything on them”. Here they are. Long cuffs that go up your sleeve." },
    ],
  },
];

export const COLLECTIONS = [
  { slug: "demo-first-frost", title: "For the first frost", description: "Mittens, socks and hats for the morning the grass turns white.", image: "/images/texture-colourwork.webp", items: ["star-mittens", "forest-socks", "pompom-beanie", "striped-scarf", "house-socks", "cable-headband"] },
  { slug: "demo-one-of-a-kind", title: "Only one in the world", description: "Pieces that were made once and won't be made again.", image: "/images/making.webp", items: ["yoke-sweater", "rust-cardigan", "tulip-blanket", "cable-blanket"] },
];

export const REVIEW_TEXTS = [
  "They fit exactly as described and arrived in a week.",
  "Warmer than anything I've bought in a shop. The stitches are so even.",
  "There was a handwritten note in the parcel. It made my day.",
  "The colour is a little darker than on my screen, but I like it even more.",
  "Beautiful work. I've already asked for a second pair.",
];
