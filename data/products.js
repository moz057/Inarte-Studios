/* ==========================================================================
   INARTE STUDIOS · PRODUCT DATA
   --------------------------------------------------------------------------
   This is the ONLY file you need to edit to add, change or remove products.
   Prices and colors come from the Instagram "Bags Catalog" highlight.

   PLEASE CHECK: Halaya (5,900), Peridot, Soirée Hibiscus and White were
   partly covered in the screenshots. Milkshake and Sky (Pool Party) have a
   "*" in the catalog that is not explained. Every "status" is a guess:
   set "onhand" or "preorder" for each product. Anything in [SQUARE
   BRACKETS] is a placeholder and shows highlighted until replaced.
   Photos are cut from the catalog screenshots; swap in camera photos with
   tools/prepare-photo.py when you have them.

   Product fields
     id           url-safe name, used in the link: product.html?id=wood-bag
     name         display name
     collection   one of the collection keys below
     category     "bag" | "pouch" | "card-holder" | "home"
     price        one price in pesos, e.g. 1800 (shown as ₱1,800)
     sizes        instead of price, when there is a Regular and a Mini:
                  [{ name: "Regular", price: 2600 }, { name: "Mini", price: 1800 }]
     status       "onhand" (ready to ship) | "preorder" (made to order)
                  Shown only on the product page and in the catalog filter.
     colorways    [{ name, swatch (hex color), image }]
                  A colorway can override "price", "sizes" or "status".
     description  1–3 friendly sentences
     materials, dimensions, strap, care   short text
     isBestSeller true to show it in "Besties' faves" on the Home page

   An "image" is a path WITHOUT size or extension, e.g.
   "img/products/wood-bourbon". The site loads -400/-800 .webp/.jpg.
   ========================================================================== */

window.INARTE_DATA = {
  "collections": [
    {
      "key": "wood",
      "name": "Wood Bags",
      "blurb": "Warm wood beads in our signature brown tones"
    },
    {
      "key": "soiree",
      "name": "Soirée",
      "blurb": "Crystal and wood handbags for the big nights"
    },
    {
      "key": "tea-party",
      "name": "Tea Party",
      "blurb": "Dainty crystal-bead bags made for brunch dates"
    },
    {
      "key": "pool-party",
      "name": "Pool Party",
      "blurb": "Bright, summery and beach-trip ready"
    },
    {
      "key": "mi-amigas",
      "name": "Mi Amigas",
      "blurb": "Boxy crystal bags named after the friends who wear them"
    },
    {
      "key": "caffeine",
      "name": "Caffeine",
      "blurb": "Beaded hand bags in coffee-shop shades"
    },
    {
      "key": "hearts",
      "name": "Hearts",
      "blurb": "Heart-shaped bags and pouches"
    },
    {
      "key": "maajo",
      "name": "inarte × Maajo",
      "blurb": "Our collab with Maajo Leather: beads meet leather"
    },
    {
      "key": "pouches",
      "name": "Pouches & Card Holders",
      "blurb": "Little beaded pieces for your everyday things"
    },
    {
      "key": "home",
      "name": "Home",
      "blurb": "Beaded dishes and trays for your vanity"
    }
  ],
  "products": [
    {
      "id": "wood-bag",
      "name": "Wood Bag",
      "collection": "wood",
      "category": "bag",
      "sizes": [
        {
          "name": "Regular",
          "price": 2500
        },
        {
          "name": "Mini",
          "price": 2200
        }
      ],
      "status": "onhand",
      "colorways": [
        {
          "name": "Bourbon",
          "swatch": "#161719",
          "image": "img/products/wood-bourbon"
        },
        {
          "name": "Arabica",
          "swatch": "#56312B",
          "image": "img/products/wood-arabica"
        },
        {
          "name": "Blanca",
          "swatch": "#926A3F",
          "image": "img/products/wood-blanca"
        },
        {
          "name": "Liberica",
          "swatch": "#86421D",
          "image": "img/products/wood-liberica"
        }
      ],
      "description": "Our wood-bead classic: roomy, light and beaded by hand, one wooden bead at a time.",
      "materials": "Wood beads",
      "dimensions": "[SIZE]",
      "strap": "[STRAP INFO]",
      "care": "[CARE TIPS]",
      "isBestSeller": true
    },
    {
      "id": "soiree",
      "name": "Soirée Handbag",
      "collection": "soiree",
      "category": "bag",
      "price": 2200,
      "status": "preorder",
      "colorways": [
        {
          "name": "Arabica",
          "swatch": "#221412",
          "image": "img/products/soiree-arabica"
        },
        {
          "name": "Liberica",
          "swatch": "#6C3A1C",
          "image": "img/products/soiree-liberica"
        },
        {
          "name": "Blanca",
          "swatch": "#E7D9BF",
          "image": "img/products/soiree-blanca"
        },
        {
          "name": "Black",
          "swatch": "#0D0D0D",
          "image": "img/products/soiree-black"
        },
        {
          "name": "Hibiscus",
          "swatch": "#471216",
          "image": "img/products/soiree-hibiscus"
        },
        {
          "name": "White",
          "swatch": "#E9E9EC",
          "image": "img/products/soiree-white"
        }
      ],
      "description": "A rounded little handbag in crystal and wood beads, made for weddings, debuts and every big night out.",
      "materials": "Crystal and wood beads",
      "dimensions": "[SIZE]",
      "strap": "[STRAP INFO]",
      "care": "[CARE TIPS]",
      "isBestSeller": true
    },
    {
      "id": "tea-party",
      "name": "Tea Party Bag",
      "collection": "tea-party",
      "category": "bag",
      "sizes": [
        {
          "name": "Regular",
          "price": 2600
        },
        {
          "name": "Mini",
          "price": 1800
        }
      ],
      "status": "preorder",
      "colorways": [
        {
          "name": "Jasmine Tea",
          "swatch": "#E9C0AD",
          "image": "img/products/tea-party-jasmine-tea"
        },
        {
          "name": "Butterfly Pea",
          "swatch": "#C7B8D8",
          "image": "img/products/tea-party-butterfly-pea"
        },
        {
          "name": "Bubble Tea",
          "swatch": "#CEA073",
          "image": "img/products/tea-party-bubble-tea"
        },
        {
          "name": "Hibiscus Tea",
          "swatch": "#962324",
          "image": "img/products/tea-party-hibiscus-tea"
        },
        {
          "name": "Black Tea",
          "swatch": "#312620",
          "image": "img/products/tea-party-black-tea"
        }
      ],
      "description": "A dainty flap bag in clear crystal beads, pretty enough for brunch and sturdy enough for every day.",
      "materials": "Acrylic crystal beads",
      "dimensions": "[SIZE]",
      "strap": "Regular: 2 detachable straps (sling and shoulder). Mini: 30\" detachable sling.",
      "care": "[CARE TIPS]",
      "isBestSeller": true
    },
    {
      "id": "pool-party-2",
      "name": "Pool Party 2.0",
      "collection": "pool-party",
      "category": "bag",
      "sizes": [
        {
          "name": "Regular",
          "price": 2600
        },
        {
          "name": "Mini",
          "price": 1600
        }
      ],
      "status": "preorder",
      "colorways": [
        {
          "name": "Cola",
          "swatch": "#252422",
          "image": "img/products/pool-party-2-cola"
        },
        {
          "name": "Butter",
          "swatch": "#F8DD9C",
          "image": "img/products/pool-party-2-butter"
        },
        {
          "name": "Kiwi",
          "swatch": "#1B553C",
          "image": "img/products/pool-party-2-kiwi"
        },
        {
          "name": "Blueberry",
          "swatch": "#2C4D9E",
          "image": "img/products/pool-party-2-blueberry",
          "sizes": [
            {
              "name": "Regular",
              "price": 2600
            },
            {
              "name": "Mini",
              "price": 1700
            }
          ]
        },
        {
          "name": "Flamingo",
          "swatch": "#E85B6F",
          "image": "img/products/pool-party-2-flamingo",
          "sizes": [
            {
              "name": "Regular",
              "price": 2600
            },
            {
              "name": "Mini",
              "price": 1700
            }
          ]
        },
        {
          "name": "Cocoa",
          "swatch": "#352321",
          "image": "img/products/pool-party-2-cocoa",
          "sizes": [
            {
              "name": "Regular",
              "price": 2600
            },
            {
              "name": "Mini",
              "price": 1700
            }
          ]
        }
      ],
      "description": "Bright, chalky beads in a structured flap bag. Summery, playful and beach-trip ready.",
      "materials": "Acrylic chalk beads",
      "dimensions": "[SIZE]",
      "strap": "Regular: 2 detachable straps (sling and shoulder). Mini: 30\" detachable sling.",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "pool-party",
      "name": "Pool Party Shoulder Bag",
      "collection": "pool-party",
      "category": "bag",
      "price": 1700,
      "status": "preorder",
      "colorways": [
        {
          "name": "Kiwi",
          "swatch": "#1C7A4C",
          "image": "img/products/pool-party-kiwi"
        },
        {
          "name": "Marmalade",
          "swatch": "#E9981C",
          "image": "img/products/pool-party-marmalade"
        },
        {
          "name": "Flamingo",
          "swatch": "#CE207D",
          "image": "img/products/pool-party-flamingo"
        },
        {
          "name": "Lemonade",
          "swatch": "#CEB116",
          "image": "img/products/pool-party-lemonade"
        },
        {
          "name": "Cola",
          "swatch": "#1C1C23",
          "image": "img/products/pool-party-cola"
        },
        {
          "name": "Milkshake",
          "swatch": "#F2E2E1",
          "image": "img/products/pool-party-milkshake",
          "price": 1900
        },
        {
          "name": "Sky",
          "swatch": "#6FA3C7",
          "image": "img/products/pool-party-sky",
          "price": 1900
        },
        {
          "name": "Blueberry",
          "swatch": "#1A69BD",
          "image": "img/products/pool-party-blueberry"
        }
      ],
      "description": "The original Pool Party: a bright beaded shoulder bag that goes from the beach to the mall.",
      "materials": "[MATERIALS, e.g. acrylic beads]",
      "dimensions": "[SIZE]",
      "strap": "Beaded shoulder strap",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "mi-amigas",
      "name": "Mi Amigas Bag",
      "collection": "mi-amigas",
      "category": "bag",
      "sizes": [
        {
          "name": "Regular",
          "price": 2000
        },
        {
          "name": "Mini",
          "price": 1800
        }
      ],
      "status": "preorder",
      "colorways": [
        {
          "name": "Angela",
          "swatch": "#E996CF",
          "image": "img/products/mi-amigas-angela"
        },
        {
          "name": "Kiara",
          "swatch": "#F8A316",
          "image": "img/products/mi-amigas-kiara"
        },
        {
          "name": "Jo",
          "swatch": "#2D3D27",
          "image": "img/products/mi-amigas-jo"
        },
        {
          "name": "Dariz",
          "swatch": "#FEF1EB",
          "image": "img/products/mi-amigas-dariz"
        },
        {
          "name": "Rob",
          "swatch": "#241818",
          "image": "img/products/mi-amigas-rob"
        }
      ],
      "description": "A boxy crystal-bead bag with a top handle, named after the friends who wear them.",
      "materials": "Acrylic crystal beads",
      "dimensions": "[SIZE]",
      "strap": "Regular: detachable sling. Mini: 30\" detachable sling.",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "caffeine",
      "name": "Caffeine Bag",
      "collection": "caffeine",
      "category": "bag",
      "price": 1800,
      "status": "preorder",
      "colorways": [
        {
          "name": "Espresso",
          "swatch": "#1E1B18",
          "image": "img/products/caffeine-espresso"
        },
        {
          "name": "Latte",
          "swatch": "#F2DBB7",
          "image": "img/products/caffeine-latte"
        },
        {
          "name": "Mocha",
          "swatch": "#651F14",
          "image": "img/products/caffeine-mocha"
        },
        {
          "name": "Flat White",
          "swatch": "#EDCFC2",
          "image": "img/products/caffeine-flat-white"
        },
        {
          "name": "Matcha",
          "swatch": "#3B6D43",
          "image": "img/products/caffeine-matcha"
        },
        {
          "name": "Decaf",
          "swatch": "#E41818",
          "image": "img/products/caffeine-decaf"
        },
        {
          "name": "Sakura",
          "swatch": "#F599A5",
          "image": "img/products/caffeine-sakura"
        }
      ],
      "description": "A sweet beaded hand bag in coffee-shop shades. Order your usual.",
      "materials": "Acrylic crystal beads",
      "dimensions": "[SIZE]",
      "strap": "Beaded top handle",
      "care": "[CARE TIPS]",
      "isBestSeller": true
    },
    {
      "id": "hearts",
      "name": "Hearts Shoulder Bag",
      "collection": "hearts",
      "category": "bag",
      "price": 1800,
      "status": "preorder",
      "colorways": [
        {
          "name": "Eros",
          "swatch": "#A31B1C",
          "image": "img/products/hearts-eros"
        },
        {
          "name": "Agape",
          "swatch": "#EFEAE4",
          "image": "img/products/hearts-agape"
        },
        {
          "name": "Philia",
          "swatch": "#3C2520",
          "image": "img/products/hearts-philia"
        },
        {
          "name": "Storge",
          "swatch": "#F8D4D4",
          "image": "img/products/hearts-storge"
        }
      ],
      "description": "A heart-shaped beaded shoulder bag, named after the four Greek words for love.",
      "materials": "[MATERIALS]",
      "dimensions": "[SIZE]",
      "strap": "Beaded shoulder strap",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "heart-pouch",
      "name": "Heart Pouch",
      "collection": "hearts",
      "category": "pouch",
      "price": 1000,
      "status": "preorder",
      "colorways": [
        {
          "name": "Black",
          "swatch": "#2A2B27",
          "image": "img/products/heart-pouch-black"
        },
        {
          "name": "Pink",
          "swatch": "#DF1C3F",
          "image": "img/products/heart-pouch-pink"
        },
        {
          "name": "Red",
          "swatch": "#C50E12",
          "image": "img/products/heart-pouch-red"
        }
      ],
      "description": "A chunky little heart in matte beads, just big enough for your lip tint, cards and keys.",
      "materials": "[MATERIALS]",
      "dimensions": "[SIZE]",
      "strap": "[STRAP INFO]",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "latik",
      "name": "Latik",
      "collection": "maajo",
      "category": "bag",
      "price": 3100,
      "status": "preorder",
      "colorways": [
        {
          "name": "Blanca",
          "swatch": "#B9AA90",
          "image": "img/products/maajo-latik-blanca"
        },
        {
          "name": "Arabica",
          "swatch": "#1D110F",
          "image": "img/products/maajo-latik-arabica"
        }
      ],
      "description": "Made with Maajo Leather: a wood-bead shoulder bag with a leather strap and trim.",
      "materials": "Wood beads and leather by Maajo Leather",
      "dimensions": "[SIZE]",
      "strap": "Leather shoulder strap",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "tableya",
      "name": "Tableya",
      "collection": "maajo",
      "category": "bag",
      "price": 3500,
      "status": "preorder",
      "colorways": [
        {
          "name": "Wood",
          "swatch": "#1E1513",
          "image": "img/products/maajo-tableya-wood"
        },
        {
          "name": "Chalk",
          "swatch": "#291514",
          "image": "img/products/maajo-tableya-chalk"
        }
      ],
      "description": "Made with Maajo Leather: a beaded crossbody with a long leather strap.",
      "materials": "Beads and leather by Maajo Leather",
      "dimensions": "[SIZE]",
      "strap": "Leather crossbody strap",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "halaya",
      "name": "Halaya",
      "collection": "maajo",
      "category": "bag",
      "price": 5900,
      "status": "preorder",
      "colorways": [
        {
          "name": "Halaya",
          "swatch": "#58392A",
          "image": "img/products/maajo-halaya"
        }
      ],
      "description": "Made with Maajo Leather: wood beads, leather handles and a statement buckle.",
      "materials": "Wood beads and leather by Maajo Leather",
      "dimensions": "[SIZE]",
      "strap": "Leather handles",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "ice-cream-pouch",
      "name": "Ice Cream Pouch",
      "collection": "pouches",
      "category": "pouch",
      "price": 900,
      "status": "onhand",
      "colorways": [
        {
          "name": "Mint",
          "swatch": "#C6F1A2",
          "image": "img/products/ice-cream-pouch-mint"
        },
        {
          "name": "Strawberry",
          "swatch": "#F2B5BB",
          "image": "img/products/ice-cream-pouch-strawberry"
        },
        {
          "name": "Vanilla",
          "swatch": "#E4CDB3",
          "image": "img/products/ice-cream-pouch-vanilla"
        }
      ],
      "description": "A square beaded pouch in speckled ice cream colors. Toss it in your bag for cards, coins and lip tint.",
      "materials": "[MATERIALS]",
      "dimensions": "[SIZE]",
      "strap": "[STRAP INFO]",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "y2k-card-holder",
      "name": "Y2K Movies Card Holder",
      "collection": "pouches",
      "category": "card-holder",
      "price": 450,
      "status": "preorder",
      "colorways": [
        {
          "name": "Legally Blonde",
          "swatch": "#BA225B",
          "image": "img/products/y2k-legally-blonde"
        },
        {
          "name": "Mean Girls",
          "swatch": "#AC586C",
          "image": "img/products/y2k-mean-girls"
        },
        {
          "name": "Wild Child",
          "swatch": "#695889",
          "image": "img/products/y2k-wild-child"
        },
        {
          "name": "Mamma Mia",
          "swatch": "#0F1638",
          "image": "img/products/y2k-mamma-mia"
        },
        {
          "name": "Aquamarine",
          "swatch": "#2B8391",
          "image": "img/products/y2k-aquamarine"
        },
        {
          "name": "Easy A",
          "swatch": "#181B1F",
          "image": "img/products/y2k-easy-a"
        },
        {
          "name": "Princess Diaries",
          "swatch": "#D9DED3",
          "image": "img/products/y2k-princess-diaries"
        },
        {
          "name": "Ella Enchanted",
          "swatch": "#246745",
          "image": "img/products/y2k-ella-enchanted"
        }
      ],
      "description": "A beaded card holder for each of your favorite Y2K movies.",
      "materials": "Acrylic crystal beads",
      "dimensions": "4 × 3 inches",
      "strap": "None",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "trinket-dish",
      "name": "Trinket Dish",
      "collection": "home",
      "category": "home",
      "price": 550,
      "status": "onhand",
      "colorways": [
        {
          "name": "Morganite",
          "swatch": "#A13C49",
          "image": "img/products/trinket-dish-morganite"
        },
        {
          "name": "Amethyst",
          "swatch": "#763F76",
          "image": "img/products/trinket-dish-amethyst"
        },
        {
          "name": "Aquamarine",
          "swatch": "#258AAF",
          "image": "img/products/trinket-dish-aquamarine"
        },
        {
          "name": "Sapphire",
          "swatch": "#153F83",
          "image": "img/products/trinket-dish-sapphire"
        },
        {
          "name": "Peridot",
          "swatch": "#719252",
          "image": "img/products/trinket-dish-peridot"
        },
        {
          "name": "Emerald",
          "swatch": "#1F3B2C",
          "image": "img/products/trinket-dish-emerald"
        }
      ],
      "description": "A square beaded dish for your rings, earrings and little treasures, in gemstone colors.",
      "materials": "[MATERIALS]",
      "dimensions": "[SIZE]",
      "strap": "None",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    },
    {
      "id": "vanity-tray",
      "name": "Vanity Tray",
      "collection": "home",
      "category": "home",
      "price": 1350,
      "status": "preorder",
      "colorways": [
        {
          "name": "Pink + Green",
          "swatch": "#E46A93",
          "image": "img/products/vanity-tray-pink-green"
        },
        {
          "name": "Blue + Purple",
          "swatch": "#6C63C9",
          "image": "img/products/vanity-tray-blue-purple"
        },
        {
          "name": "Yellow + Pink",
          "swatch": "#F2C744",
          "image": "img/products/vanity-tray-yellow-pink"
        },
        {
          "name": "Orange + Yellow + Purple",
          "swatch": "#F08A2C",
          "image": "img/products/vanity-tray-orange-yellow-purple"
        }
      ],
      "description": "A two-tone beaded tray to keep your vanity neat and pretty.",
      "materials": "[MATERIALS]",
      "dimensions": "[SIZE]",
      "strap": "None",
      "care": "[CARE TIPS]",
      "isBestSeller": false
    }
  ]
};
