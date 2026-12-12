


// import weddingPlanner from "./wedding-planner";

import digitalLifePlanner from "./2027DigitalLifePlanner";

export const products = [
    digitalLifePlanner,
];

export const getProductBySlug = (slug) => {
    return products.find((product) => product.slug === slug);
};
