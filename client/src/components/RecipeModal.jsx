import {useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import {TfiClose} from 'react-icons/tfi';
import api from "../utils/api";
import './RecipeModal.css';

const RecipeModal = () => {
    const location = useLocation();
    const recipe = location.state;
    console.log('recipe', recipe);
    const navigate = useNavigate();
    const modalTitle = recipe === null ? 'Create Recipe' : 'Edit Recipe';
    const [recipeUrl, setRecipeUrl] = useState('');
    const [isImporting, setIsImporting] = useState(false);
    const [importError, setImportError] = useState('');
    const [importSuccess, setImportSuccess] = useState(false);
    const [formData, setFormData] = useState(
        (recipe === null) ? {
            title: '',
            description: '',
            cookTime: '',
            prepTime: '',
            rating: '',
            category: 'Entree',
            ingredients: '',
            instructions: '',
            image: '',
            notes: '',
        } : {
            _id: recipe._id,
            title: recipe.title || '',
            description: recipe.description || '',
            cookTime: recipe.cookTime || '',
            prepTime: recipe.prepTime || '',
            rating: recipe.rating || '',
            category: recipe.category || 'Entree',
            ingredients: recipe.ingredients.join('\n') || '',
            instructions: recipe.instructions || '',
            image: recipe.image || '',
            notes: recipe.notes || '',
        }
    );
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleImport = async (e) => {
        e.preventDefault();
        setIsImporting(true);
        setImportError('');
        setImportSuccess(false);

        try {
            const res = await api.post('/recipes/from-url', { url: recipeUrl.trim() });
            const importedRecipe = res.data.recipe;
            setFormData((current) => ({
                ...current,
                title: importedRecipe.title,
                description: importedRecipe.description || '',
                cookTime: importedRecipe.cookTime ?? '',
                prepTime: importedRecipe.prepTime ?? '',
                category: importedRecipe.category,
                ingredients: importedRecipe.ingredients.join('\n'),
                instructions: importedRecipe.instructions,
                image: importedRecipe.image || '',
                notes: importedRecipe.notes || '',
            }));
            setImportSuccess(true);
        } catch (err) {
            console.error('Error importing recipe:', err);
            setImportError(err.response?.data?.message || 'Unable to import the recipe. Please try again.');
        } finally {
            setIsImporting(false);
        }
    };

    const updateRecipe = (updatedRecipe) => {
        api.put(`/recipes/${updatedRecipe._id}`, updatedRecipe) // Ensure the correct backend URL
        .then((res) => {
            navigate(`/recipe/${res?.data?.slug || updatedRecipe._id}`);
        })
        .catch((err) => {
            console.error(err);
        });
    };

    const saveNewRecipe = (newRecipe) => {
        api.post('/recipes/', newRecipe)
        .then((res) => {
            console.log('res.data', res.data);
            navigate(`/recipe/${res?.data?.slug || res?.data?._id}`);
        })
        .catch((err) => {
            console.error(err);
            // navigate('/');
        });
    };

    const handleClose = () => {
        console.log('recipe', recipe);
        recipe === null ? navigate('/') : navigate(`/recipe/${recipe.slug || recipe._id}`);
    }

    const handleSave = () => {
        const updatedRecipe = {
            ...formData,
            ingredients: formData.ingredients
                .split(/[\r\n]+/)
                .map(ingredient => ingredient.trim())
                .filter(Boolean)
        };
        console.log('updatedRecipe', updatedRecipe);
        recipe === null ? saveNewRecipe(updatedRecipe) : updateRecipe(updatedRecipe)
    };

    return (
        <div className="recipe-modal-overlay">
            <div className="recipe-modal">
                <div className="modal-header">
                    <h2 className="modal-title">{modalTitle}</h2>
                    <button
                        onClick={handleClose}
                        className="button button-square"
                        >
                        <span className='close-icon'><TfiClose size={24} /></span>
                    </button>
                </div>
                <div className="modal-content">
                    {recipe === null && (
                        <form className="recipe-import" onSubmit={handleImport}>
                            <label htmlFor="recipe-url" className="label">Import from URL</label>
                            <input
                                id="recipe-url"
                                type="url"
                                value={recipeUrl}
                                onChange={(e) => {
                                    setRecipeUrl(e.target.value);
                                    setImportError('');
                                    setImportSuccess(false);
                                }}
                                placeholder="https://example.com/recipe"
                                className="input"
                                required
                                disabled={isImporting}
                            />
                            <button
                                type="submit"
                                className="button"
                                disabled={isImporting || !recipeUrl.trim()}
                            >
                                {isImporting ? 'Importing...' : 'Import Recipe'}
                            </button>
                            {importError && <p className="import-error" role="alert">{importError}</p>}
                            {importSuccess && <p role="status">Recipe imported. Review the fields below, then save.</p>}
                        </form>
                    )}
                    <fieldset className="recipe-fields" disabled={isImporting}>
                    <label htmlFor="title" className="label">Title</label>
                    <input
                        type="text"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="Title"
                        className="input"
                        autoFocus
                    />
                    <label htmlFor="description" className="label">Description</label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Description"
                        className="textarea"
                    />
                    <label htmlFor="cookTime" className="label">Cook Time</label>
                    <input
                        type="number"
                        name="cookTime"
                        value={formData.cookTime}
                        onChange={handleChange}
                        placeholder="Cook Time"
                        className="input"
                    />
                    <label htmlFor="prepTime" className="label">Prep Time</label>
                    <input
                        type="number"
                        name="prepTime"
                        value={formData.prepTime}
                        onChange={handleChange}
                        placeholder="Prep Time"
                        className="input"
                    />
                    <label htmlFor="rating" className="label">Rating</label>
                    <input
                        type="number"
                        name="rating"
                        value={formData.rating}
                        onChange={handleChange}
                        placeholder="Rating"
                        className="input"
                    />
                    <label htmlFor="category" className="label">Category</label>
                    <select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        className="select"
                    >
                        <option value="">Select Category</option>
                        <option value="Appetizer">Appetizer</option>
                        <option value="Breakfast">Breakfast</option>
                        <option value="Dessert">Dessert</option>
                        <option value="Drink">Drink</option>
                        <option value="Entree">Entree</option>
                        <option value="Salad">Salad</option>
                        <option value="Side">Side</option>
                    </select>
                    <label htmlFor="ingredients" className="label">Ingredients (one per line)</label>
                    <textarea
                        id="ingredients"
                        name="ingredients"
                        value={formData.ingredients}
                        onChange={handleChange}
                        placeholder={'3 garlic cloves, minced\n2 tbsp olive oil'}
                        rows={6}
                        className="textarea"
                    />
                    <label htmlFor="instructions" className="label">Instructions</label>
                    <textarea
                        name="instructions"
                        value={formData.instructions}
                        onChange={handleChange}
                        placeholder="Instructions"
                        className="textarea"
                    />
                    <label htmlFor="image" className="label">Image</label>
                    <input
                        type="text"
                        name="image"
                        value={formData.image}
                        onChange={handleChange}
                        placeholder="Image URL"
                        className="input"
                    />
                    <label htmlFor="notes" className="label">Notes</label>
                    <textarea
                        name="notes"
                        value={formData.notes}
                        onChange={handleChange}
                        placeholder="Notes"
                        className="textarea"
                    />
                    </fieldset>
                </div>
                <div className="modal-footer">
                    <button
                        onClick={handleClose}
                        className="button button-cancel"
                        >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="button button-save"
                        disabled={isImporting}
                        >
                        Save
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RecipeModal;