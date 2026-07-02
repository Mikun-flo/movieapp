import { Client, Databases, ID, Query } from "appwrite";

const PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID;
const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID;
const COLLECTION_ID = import.meta.env.VITE_APPWRITE_COLLECTION_ID;
const hasAppwriteConfig = Boolean(PROJECT_ID && DATABASE_ID && COLLECTION_ID);

const client = hasAppwriteConfig
  ? new Client().setEndpoint("https://cloud.appwrite.io/v1").setProject(PROJECT_ID)
  : null;

const database = hasAppwriteConfig ? new Databases(client) : null;

const fallbackTrendingMovies = [
  {
    $id: "fallback-1",
    title: "Inception",
    poster_url: "https://image.tmdb.org/t/p/w500/8te78pS2Xm0pz85ifgL9n3L26k8.jpg",
  },
  {
    $id: "fallback-2",
    title: "Interstellar",
    poster_url: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
  },
  {
    $id: "fallback-3",
    title: "The Dark Knight",
    poster_url: "https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
  },
];

export const updateSearchCount = async (searchTerm, movie) => {
  if (!hasAppwriteConfig || !database) return;

  try {
    const result = await database.listDocuments(DATABASE_ID, COLLECTION_ID, [
      Query.equal("searchTerm", searchTerm),
    ]);

    if (result.documents.length > 0) {
      const doc = result.documents[0];

      await database.updateDocument(DATABASE_ID, COLLECTION_ID, doc.$id, {
        count: doc.count + 1,
      });
    } else {
      await database.createDocument(DATABASE_ID, COLLECTION_ID, ID.unique(), {
        searchTerm,
        count: 1,
        movie_id: movie?.id,
        poster_url: `https://image.tmdb.org/t/p/w500${movie?.poster_path}`,
      });
    }
  } catch (error) {
    console.error(error);
  }
};

export const getTrendingMovies = async () => {
  if (!hasAppwriteConfig || !database) {
    return fallbackTrendingMovies;
  }

  try {
    const result = await database.listDocuments(DATABASE_ID, COLLECTION_ID, [
      Query.limit(5),
      Query.orderDesc("count"),
    ]);

    return result.documents.length > 0 ? result.documents : fallbackTrendingMovies;
  } catch (error) {
    console.error(error);
    return fallbackTrendingMovies;
  }
};
