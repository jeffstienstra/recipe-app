import './Home.css';
import { useCallback, useEffect, useState } from "react";
import { Link } from 'react-router-dom';
import { FiPlus } from "react-icons/fi";
import api from "../utils/api";
import RecipeCard from "../components/RecipeCard";
import { Input } from '@headlessui/react'

const Home = () => {
    const [isUser, setIsUser] = useState(null); // Replace with auth check
    const [recipes, setRecipes] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isFetchingData, setIsFetchingData] = useState(false);
    const [joke, setJoke] = useState('');
    const [isFetchingJoke, setIsFetchingJoke] = useState(false);
    const [jokeError, setJokeError] = useState('');

    const fetchDadJoke = useCallback(async () => {
        setIsFetchingJoke(true);
        setJokeError('');
        try {
            const res = await fetch('https://icanhazdadjoke.com/', {
                headers: {
                    'Accept': 'application/json',
                    'User-Agent':  'JustGiveMeTheRecipe.com',
                },
            })
            if (!res.ok) throw new Error(`Joke request failed: ${res.status}`);
            const data = await res.json();
            if (typeof data.joke !== 'string' || !data.joke.trim()) {
                throw new Error('Joke response did not contain a joke');
            }
            setJoke(data.joke);
        } catch (err) {
            console.error('Error fetching joke:', err);
            setJokeError('Unable to load a joke. Please try again.');
        } finally {
            setIsFetchingJoke(false);
        }
    }, []);

    useEffect(() => {
        setIsUser(false); // Replace with user auth check
        const jokeTimeout = setTimeout(fetchDadJoke, 2000);

        async function fetchRecipes() {
            setIsFetchingData(true);

            try {
                const res = await api.get('/recipes/');
                setRecipes(res.data);
            } catch (err) {
                console.error(err);
            } finally {
                clearTimeout(jokeTimeout);
                setIsFetchingData(false);
            }
        }
        fetchRecipes();
        return () => clearTimeout(jokeTimeout);
    }, [fetchDadJoke]);

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
    };

    const filteredRecipes = recipes.filter((recipe) => {
        const searchFields = [
            recipe.title,
            recipe.description,
            recipe.category,
            recipe.ingredients.join(' '),
            recipe.instructions,
            recipe.notes,
        ].join(' ').toLowerCase();
        return searchFields.includes(searchQuery.toLowerCase());
    });

    return (
        <div className="home-container">
            <div className="header-container">
                <div id='focus-reset' tabIndex="-1" className="focus-reset">
                    <Input
                        className="input"
                        type="text"
                        placeholder="Search"
                        value={searchQuery}
                        onChange={handleSearchChange}
                    />
                </div>
                {!isUser && (
                    <Link to={'/recipe/new'} className="button button-square"><FiPlus size={24} /></Link>
                )}
            </div>
            {isFetchingData ? (
                <>
                    <p>The server is starting up...</p>
                    {(joke || jokeError) && (
                        <div className="loading-container">
                            {joke && (
                                <>
                                    <p>Hey, have you heard this one?</p>
                                    <h4>{joke}</h4>
                                </>
                            )}
                            {jokeError && <p role="alert">{jokeError}</p>}
                            <button
                                type="button"
                                className="button"
                                onClick={fetchDadJoke}
                                disabled={isFetchingJoke}
                            >
                                {isFetchingJoke ? 'Loading joke...' : 'New joke'}
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="grid">
                    {filteredRecipes?.map((recipe) => (
                        <RecipeCard
                            key={recipe._id}
                            recipe={recipe}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default Home;
