// Adds a few SAMPLE ingredients and recipes so the pages have something to show.
// The values are only examples: check / replace them with your own data. Runs only on an empty database.
// Usage: npm run seed
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const NOTE = "（示例数据，请核对后修改）";

// yinYang: 0 紫外线 … 5 黄色 … 10 远红外线
const ingredients = [
  { name: "梨", yinYang: 2, elements: ["金"], functions: "生津润燥，清热化痰" },
  { name: "冰糖", yinYang: 1, elements: ["土"], functions: "润肺止咳，和胃" },
  { name: "川贝", yinYang: 3, elements: ["金"], functions: "清热润肺，化痰止咳" },
  { name: "白萝卜", yinYang: 3, elements: ["金"], functions: "顺气消食，止咳化痰" },
  { name: "蜂蜜", yinYang: 4, elements: ["土"], functions: "润肺止咳，润肠通便" },
  { name: "糙米", yinYang: 5, elements: ["土"], functions: "健脾养胃，补中益气" },
  { name: "红枣", yinYang: 6, elements: ["土"], functions: "补中益气，养血安神" },
  { name: "生姜", yinYang: 7, elements: ["金", "火"], functions: "发汗解表，温中止呕，驱寒" },
  { name: "红糖", yinYang: 6, elements: ["土"], functions: "温中补虚，活血" },
];

const recipes = [
  {
    title: "冰糖川贝炖雪梨",
    summary: "润肺止咳的经典甜汤",
    functions: "润肺止咳，清热生津",
    symptoms: ["喉咙痛", "咳嗽", "口干"],
    cookTime: 45,
    servings: 1,
    difficulty: "简单",
    cautions: "脾胃虚寒、腹泻者少食",
    ingredients: [["梨", "1 个"], ["川贝", "3 克"], ["冰糖", "适量"]],
    steps: ["梨洗净，从顶部切开当盖子，挖去果核", "川贝研成粉，和冰糖一起放进梨里", "盖上梨盖，放入炖盅，隔水炖 40 分钟"],
  },
  {
    title: "蜂蜜白萝卜水",
    summary: "简单的润喉饮品",
    functions: "顺气化痰，润喉",
    symptoms: ["喉咙痛", "咳嗽", "有痰"],
    cookTime: 15,
    servings: 2,
    difficulty: "简单",
    ingredients: [["白萝卜", "半根"], ["蜂蜜", "1 匙"]],
    steps: ["白萝卜切丝，加水煮 10 分钟", "放到温热（不烫手）后加入蜂蜜拌匀"],
    tips: "蜂蜜不要用滚水冲，以免破坏营养",
  },
  {
    title: "红枣姜茶",
    summary: "暖身驱寒",
    functions: "温中散寒，补气养血",
    symptoms: ["手脚冰冷", "风寒感冒", "经痛"],
    cookTime: 20,
    servings: 2,
    difficulty: "简单",
    cautions: "体质燥热、喉咙红肿者不宜",
    ingredients: [["生姜", "3 片"], ["红枣", "5 颗"], ["红糖", "适量"]],
    steps: ["红枣去核，生姜切片", "加水 500 毫升煮滚后转小火煮 15 分钟", "加入红糖搅匀即可"],
  },
  {
    title: "糙米粥",
    summary: "养胃的日常主食",
    functions: "健脾养胃",
    symptoms: ["胃口不好", "消化不良"],
    cookTime: 60,
    servings: 3,
    difficulty: "简单",
    ingredients: [["糙米", "1 杯"], ["红枣", "3 颗"]],
    steps: ["糙米洗净，浸泡 2 小时以上", "加 8 倍水和红枣，大火煮滚后转小火煮约 50 分钟，期间搅拌"],
  },
];

async function main() {
  if ((await prisma.ingredient.count()) > 0) {
    console.log("Database already has data, nothing added.");
    return;
  }
  for (const i of ingredients) await prisma.ingredient.create({ data: { ...i, notes: NOTE } });

  for (const r of recipes) {
    const links = [];
    for (let k = 0; k < r.ingredients.length; k++) {
      const [name, amount] = r.ingredients[k];
      const ing = await prisma.ingredient.upsert({ where: { name }, create: { name }, update: {} });
      links.push({ ingredientId: ing.id, amount, sort: k });
    }
    const { ingredients: _, symptoms, ...fields } = r;
    await prisma.recipe.create({
      data: {
        ...fields,
        tips: (fields.tips ? fields.tips + "\n" : "") + NOTE,
        ingredients: { create: links },
        symptoms: { connectOrCreate: symptoms.map((name) => ({ where: { name }, create: { name } })) },
      },
    });
  }
  console.log(`Added ${ingredients.length} ingredients and ${recipes.length} recipes.`);
}

main().finally(() => prisma.$disconnect());
