import { useEffect, useState } from "react";
import Search from "./components/Search.jsx";
import Spinner from "./components/Spinner.jsx";
import MovieCard from "./components/MovieCard.jsx";
import { useDebounce } from "react-use";
import { getTrendingMovies, updateSearchCount } from "./appwrite.js";


const API_BASE_URL = "https://api.themoviedb.org/3";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const fallbackMovies = [
  {
    id: 1,
    title: "Inception",
    vote_average: 8.8,
    poster_path: "/8te78pS2Xm0pz85ifgL9n3L26k8.jpg",
    release_date: "2010-07-16",
    original_language: "en",
  },
  {
    id: 2,
    title: "Interstellar",
    vote_average: 8.7,
    poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    release_date: "2014-11-07",
    original_language: "en",
  },
  {
    id: 3,
    title: "The Dark Knight",
    vote_average: 8.5,
    poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
    release_date: "2008-07-18",
    original_language: "en",
  },
];

const getFallbackMovies = (query = "") => {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) return fallbackMovies;

  return fallbackMovies.filter((movie) => movie.title.toLowerCase().includes(normalizedQuery));
};

const API_OPTIONS = { 
  method: "GET",
  headers: {
    accept: "application/json",
    Authorization: `Bearer ${API_KEY}`,
  }
}

const defaultTrendingMovies = [
  {
    $id: "default-1",
    title: "Inception",
    poster_url: "https://image.tmdb.org/t/p/w500/8te78pS2Xm0pz85ifgL9n3L26k8.jpg",
  },
  {
    $id: "default-2",
    title: "Interstellar",
    poster_url: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
  },
  {
    $id: "default-3",
    title: "The Dark Knight",
    poster_url: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
  },
];

const getPosterSrc = (posterUrl) => posterUrl || "/no-movie.png";

const App = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [movieList, setMovieList] = useState([]); 
  const [trendingMovies, setTrendingMovies] = useState(defaultTrendingMovies);
  const [isLoading, setIsLoading] = useState(false);
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');  

  //Debounce the search term to prevent making too many API requests while the user is typing. 
  // The API request will only be made after the user has stopped typing for 500 milliseconds.
  useDebounce(
    () => {
      setDebouncedSearchTerm(searchTerm);
    },
    500,
    [searchTerm]
  );

 const fetchMovies = async (query = '') => {
  setIsLoading(true);
  setErrorMessage(''); 

  if (!API_KEY) {
    setMovieList(getFallbackMovies(query));
    setIsLoading(false);
    return;
  }

  try {
    const endpoint = query
    ? `${API_BASE_URL}/search/movie?query=${(encodeURIComponent(query))}`
    : `${API_BASE_URL}/discover/movie?sort_by=popularity.desc`;

    const response = await fetch(endpoint, API_OPTIONS);

   if(!response.ok) {
      throw new Error(`Failed to fetch movies`);
    }

    const data = await response.json();
    
    if (data.Response === 'False') {
      setErrorMessage(data.error || 'Failed to fetch movies');
      setMovieList([]);
      return;
    }

    setMovieList(data.results ||[] );

    if(query && data.results.length > 0) {
      await updateSearchCount(query, data.results[0]);
    }
  } catch (error) {
    console.error("Error fetching movies:", `${error}`);
    setMovieList(getFallbackMovies(query));
    setErrorMessage("");
  } finally {
    setIsLoading(false); 
  }
}

  const loadTrendingMovies = async () => {
    try {
      const movies = await getTrendingMovies();
      setTrendingMovies(movies || []);
    } catch (error) {
      console.error("Error fetching trending movies:", `${error}`);
      setTrendingMovies([]);
    }
  };

 useEffect(() => {
  fetchMovies(debouncedSearchTerm); 
 }, [debouncedSearchTerm]);

  useEffect(() => {
    loadTrendingMovies();
  }, []);

  return (
    <main>
      <div className="pattern" />

      <div className="wrapper">
        <header>
          <img src="./hero.png" alt="Hero Banner" />
          <h1>
            Find <span className="text-gradient">Movies</span> You'll Enjoy
            Without the Hassle
          </h1>
          <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        </header>

        {trendingMovies.length > 0 && (
          <section className="trending">
            <h2>Trending Movies</h2>

            <ul>
              {trendingMovies.map((movie, index) => (
                <li key={movie.$id}>
                  <p>{index + 1}</p>
                  <img
                    src={getPosterSrc(movie.poster_url)}
                    alt={movie.title}
                    onError={(event) => {
                      event.currentTarget.src = "/no-movie.png";
                      event.currentTarget.onerror = null;
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
          
        <section className="all-movies">
          <h2>All Movies</h2>

          {isLoading ? (
            <Spinner />
          ) : errorMessage ? (
            <p className="text-red-500">{errorMessage}</p>
          ) : (
            <ul>
              {movieList.map((movie) => (
                  <MovieCard key={movie.id} movie={movie} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

export default App;
