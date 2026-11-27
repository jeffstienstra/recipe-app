// One-time backfill: generates slugs for recipes that don't have one.
// Run from the server directory: node scripts/backfillSlugs.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const { uniqueSlug } = require('../controllers/recipeController');

(async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        const recipes = await Recipe.find({ slug: { $in: [null, ''] } });
        for (const recipe of recipes) {
            recipe.slug = await uniqueSlug(recipe.title, recipe._id);
            await recipe.save();
            console.log(`${recipe.title} -> ${recipe.slug}`);
        }
        console.log(`Backfilled ${recipes.length} recipe(s).`);
    } catch (err) {
        console.error(err);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
