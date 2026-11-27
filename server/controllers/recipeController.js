const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');

const slugify = (title) => String(title || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// 'new' and 'edit' would collide with client routes /recipe/new and /recipe/edit
const RESERVED_SLUGS = ['new', 'edit'];

async function uniqueSlug(title, excludeId) {
    const base = slugify(title) || 'recipe';
    let candidate = base;
    for (let n = 2; ; n++) {
        const taken = RESERVED_SLUGS.includes(candidate) ||
            await Recipe.exists(excludeId ? { slug: candidate, _id: { $ne: excludeId } } : { slug: candidate });
        if (!taken) return candidate;
        candidate = `${base}-${n}`;
    }
}
exports.uniqueSlug = uniqueSlug;

exports.getRecipe = async (req, res) => {
    console.log('getRecipe controller hit...');
    try {
        const { id } = req.params;
        const recipe = await Recipe.findOne(mongoose.isValidObjectId(id) ? { _id: id } : { slug: id });
        if (!recipe) return res.status(404).json({ message: "Recipe not found" });
        res.json(recipe);
    } catch (err) {
        res.status(500).json({ message: "Server error" });
    }
};

exports.getAllRecipes = async (req, res) => {
    console.log('getAllRecipes controller hit...');
    try {
        const recipes = await Recipe.find().sort({ updatedAt: -1 });
        // console.log('recipes:', recipes);
        res.json(recipes);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
};

exports.createRecipe = async (req, res) => {
    console.log('createRecipe controller hit...');
    try {
        const newRecipe = new Recipe(req.body);
        newRecipe.slug = await uniqueSlug(newRecipe.title);
        const savedRecipe = await newRecipe.save();
        res.status(201).json(savedRecipe);
    } catch (err) {
        console.error('Error saving recipe:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

exports.updateRecipe = async (req, res) => {
    console.log('updateRecipe controller hit...');
    try {
        const update = { ...req.body };
        if (update.title) update.slug = await uniqueSlug(update.title, req.params.id);
        const recipe = await Recipe.findByIdAndUpdate(req.params.id, update, { new: true });

        if (!recipe) {
            return res.status(404).json({ message: 'Recipe not found' });
        }

        res.json(recipe);
    }
    catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
};

exports.deleteRecipe = async (req, res) => {
    console.log('deleteRecipe controller hit...');
    try {
        const recipe = await Recipe.findByIdAndDelete(req.params.id);

        if (!recipe) {
            return res.status(404).json({ message: 'Recipe not found' });
        }

        res.json({ message: 'Recipe deleted' });
    }
    catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
}