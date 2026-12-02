import data from "@/data/games.json";
import { A, O, pipe } from "@repo/core/fp";
import type { Game, Product } from "@/lib/types";

const games = data as Game[];

export const getGames = () => games;
export const getGame = (slug: string): O.Option<Game> => pipe(games, A.find((g) => g.slug === slug));
export const getProduct = (game: Game, id: string): O.Option<Product> => pipe(game.products, A.find((p) => p.id === id));
