type T = (source: string) => string;

export const faqs = (t: T) => [
  {
    question: t("Do I need a registered business to sell?"),
    answer: t("Not to register here. Many countries let you sell the odd handmade piece privately, but the limits differ and regular selling can count as a business. Check the rules where you live. When you open your shop we ask whether you sell privately or as a trader, and buyers see your answer."),
  },
  {
    question: t("What does it cost?"),
    answer: t("Registering and listing are free. When a piece sells, woolup keeps a percentage of the sale. You'll see that percentage before you open your shop and decide whether to go ahead."),
  },
  {
    question: t("When does woolup open?"),
    answer: t("We haven't set a date. We open when there is enough good work to make a visit worthwhile, and founding makers hear about it first."),
  },
  {
    question: t("What can I sell?"),
    answer: t("Things you knitted yourself, by hand: sweaters, cardigans, hats, scarves, gloves, socks, baby clothing, blankets and accessories. Machine-made items and goods made by someone else don't belong here."),
  },
  {
    question: t("Can I sell pieces made from someone else's pattern?"),
    answer: t("That depends on the pattern. Many designers allow small-scale sales and some don't, so check the licence or ask the designer before you list."),
  },
  {
    question: t("Do I have to send to every country?"),
    answer: t("No. You choose the countries you send to and what postage costs for each of them."),
  },
  {
    question: t("Will I pay tax on what I sell?"),
    answer: t("You may have to; it depends on your country and how much you sell. EU rules also require platforms like ours to report sellers above certain thresholds to the tax authorities. We'll tell you if that applies to you."),
  },
  {
    question: t("What happens to my details?"),
    answer: t("We use them to handle your registration and to invite you. We don't sell them, and we send news only if you ask for it. Every email from us has a link to manage or remove your registration."),
  },
];
