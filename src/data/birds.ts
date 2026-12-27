/**
 * Two stretches of real footage with the model's own boxes on it. The numbers
 * are the confidences printed on those boxes, rounded; labels too blurred to
 * read are left out.
 */
export const clips = [
  {
    id: "goldfinch",
    title: "Goldfinch and chiffchaff",
    sub: "From an uploaded video",
    species: [
      { name: "Goldfinch", seen: [93, 93, 92, 94, 89, 90] },
      { name: "Chiffchaff", seen: [58, 80, 87, 88] },
    ],
  },
  {
    id: "coaltit",
    title: "Coal tit",
    sub: "From a live camera",
    species: [{ name: "Coal tit", seen: [92, 91, 92, 94, 93, 92, 92, 91, 91] }],
  },
];
