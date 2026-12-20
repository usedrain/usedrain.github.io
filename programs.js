"use strict";
(() => {
  const js = {
    heart: `const color = "#ff659a";
const heart = [
  "01100110",
  "11111111",
  "11111111",
  "01111110",
  "00111100",
  "00011000"
];

heart.forEach((row, y) => {
  [...row].forEach((bit, x) => {
    if (bit === "1") {
      pixel(12 + x, 13 + y, color);
    }
  });
});

console.log("Hello, drain!");`,
    cat: `const cat = [
  "#.........#",
  "##.......##",
  "###########",
  "###########",
  "##o#####o##",
  "##o#####o##",
  "#####x#####",
  ".#########."
];

const fur = "#c0aaff";
const eyes = "#ffd358";

cat.forEach((row, y) => {
  [...row].forEach((c, x) => {
    if (c === ".") return;
    const ink = c === "#" ? fur
      : c === "o" ? eyes : "#ff72aa";
    pixel(x + 10, y + 12, ink);
  });
});

console.log("=^..^=");`,
    rainbow: `const colors = [
  "#ff6d9d", "#ff934c", "#ffe571",
  "#71ffc4", "#88bfff", "#cd95ff"
];

for (let x = 0; x < 32; x++) {
  const y = 13 + 5 * Math.sin(x / 4);

  colors.forEach((color, i) => {
    pixel(x, y + i, color);
  });
}

console.log(colors.length + " colors");`
  };
  const ts = {
    heart:js.heart.replace("const color =", "const color: string =").replace("const heart =", "const heart: string[] ="),
    cat:js.cat.replace("const cat =", "const cat: string[] =").replace("const ink =", "const ink: string ="),
    rainbow:js.rainbow.replace("const colors =", "const colors: string[] =").replace("const y =", "const y: number =")
  };
  const py = {
    calculator:`a = float(input("a = "))
op = input("+  -  *  /  ? ")
b = float(input("b = "))

if op == "+":
    print(a + b)
elif op == "-":
    print(a - b)
elif op == "*":
    print(a * b)
elif op == "/":
    if b == 0:
        print("÷ 0 !")
    else:
        print(a / b)
else:
    print("?", op)`,
    heart:`color = "#ff659a"
heart = [
    "01100110",
    "11111111",
    "11111111",
    "01111110",
    "00111100",
    "00011000",
]

for y, row in enumerate(heart):
    for x, bit in enumerate(row):
        if bit == "1":
            pixel(12 + x, 13 + y, color)

print("Hello, drain!")`,
    cat:`cat = [
    "#.........#",
    "##.......##",
    "###########",
    "###########",
    "##o#####o##",
    "##o#####o##",
    "#####x#####",
    ".#########."
]
inks = {"#": "#c0aaff", "o": "#ffd358",
        "x": "#ff72aa"}

for y, row in enumerate(cat):
    for x, c in enumerate(row):
        if c in inks:
            pixel(x + 10, y + 12, inks[c])

print("=^..^=")`,
    rainbow:`import math

colors = [
    "#ff6d9d", "#ff934c", "#ffe571",
    "#71ffc4", "#88bfff", "#cd95ff"
]
for x in range(32):
    y = 13 + 5 * math.sin(x / 4)
    for i, ink in enumerate(colors):
        pixel(x, y + i, ink)

print(len(colors), "colors")`
  };
  const lua = {
    heart:`local heart = {
  "01100110", "11111111",
  "11111111", "01111110",
  "00111100", "00011000"
}
for y, row in ipairs(heart) do
  for x = 1, #row do
    if row:sub(x, x) == "1" then
      pixel(11+x, 12+y, "#ff659a")
    end
  end
end

print("Hello, drain!")`,
    cat:`local cat = {
  "#.........#", "##.......##",
  "###########", "###########",
  "##o#####o##", "##o#####o##",
  "#####x#####", ".#########."
}
local colors = {
  ["#"] = "#c0aaff",
  o = "#ffd358", x = "#ff72aa"
}
for y, row in ipairs(cat) do
  for x = 1, #row do
    local c = colors[row:sub(x, x)]
    if c then pixel(x+9, y+11, c) end
  end
end
print("=^..^=")`,
    rainbow:`local colors = {
  "#ff6d9d", "#ff934c", "#ffe571",
  "#71ffc4", "#88bfff", "#cd95ff"
}
for x = 0, 31 do
  local y = 13 + 5 * math.sin(x / 4)
  for i, ink in ipairs(colors) do
    pixel(x, y + i - 1, ink)
  end
end

print(#colors .. " colors")`
  };
  const sql = {
    heart:`SELECT 'Hello, drain!' AS greeting;

WITH likes(name, hearts) AS (
  VALUES ('Lua', 2), ('Rust', 3),
         ('Python', 5)
)
SELECT name, substr('♥♥♥♥♥', 1, hearts)
       AS score
FROM likes
ORDER BY hearts DESC;`,
    cat:`CREATE TABLE cats (
  name TEXT, naps INTEGER
);

INSERT INTO cats VALUES
  ('Pixel', 4), ('Luna', 6), ('Milo', 3);

SELECT name, naps
FROM cats
ORDER BY naps DESC;`,
    rainbow:`WITH rainbow(id, color) AS (
  VALUES (1, '#ff6d9d'), (2, '#ff934c'),
         (3, '#ffe571'), (4, '#71ffc4'),
         (5, '#88bfff'), (6, '#cd95ff')
)
SELECT id, color FROM rainbow;`
  };
  const rs = {
    heart:`fn main() {
    println!("Hello, drain!");
    let heart = [
        " **  ** ",
        "********",
        "********",
        " ****** ",
        "  ****  ",
        "   **   ",
    ];
    for line in heart {
        println!("{line}");
    }
}`,
    cat:`fn main() {
    let cats = ["Pixel", "Milo", "Luna"];
    for name in cats {
        println!("=^..^=  {name}");
    }
}`,
    rainbow:`fn main() {
    let colors = [
        "#ff6d9d", "#ff934c", "#ffe571",
        "#71ffc4", "#88bfff", "#cd95ff",
    ];
    for (i, color) in colors.iter().enumerate() {
        println!("{}  {}", i + 1, color);
    }
}`
  };
  window.drainPrograms={
    js:{name:"JavaScript",badge:"JS",color:"#ffdf56",samples:js,engine:"runner"},
    py:{name:"Python",badge:"Py",color:"#80caff",samples:py,engine:"python"},
    rs:{name:"Rust",badge:"Rs",color:"#ff9a79",samples:rs},
    ts:{name:"TypeScript",badge:"TS",color:"#85a7ff",samples:ts,engine:"typescript"},
    lua:{name:"Lua",badge:"Lu",color:"#c1a8ff",samples:lua,engine:"lua"},
    sql:{name:"SQL",badge:"DB",color:"#68dfc5",samples:sql,engine:"sql"}
  };
})();
