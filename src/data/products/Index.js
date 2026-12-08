


// import weddingPlanner from "./wedding-planner";

import digitalLifePlanner from "./2027DigitalLifePlanner";
import adventCalendar from "./adventCalender";

export const products = [
   adventCalendar,
    digitalLifePlanner,
];

export const getProductBySlug = (slug) => {
    return products.find((product) => product.slug === slug);
};
