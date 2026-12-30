import { expect, it } from "vitest";
import { ApiError, toUserMessage } from "./api-error";

it("explique un refus d'action sur un routeur au lieu du 409 générique", () => {
  const error = new ApiError("http", 409, {
    type: "https://api.ronetz.com/problems/router-transition-forbidden",
    title: "Conflict",
    status: 409,
  });
  expect(toUserMessage(error)).toBe(
    "Cette action n’est pas possible dans l’état actuel du routeur (une autre action est peut-être en cours, ou le routeur a été retiré). Rechargez la page pour voir son état.",
  );
});

it("garde le message 409 générique pour les autres conflits", () => {
  const error = new ApiError("http", 409, {
    type: "https://api.ronetz.com/problems/conflict",
    title: "Conflict",
    status: 409,
  });
  expect(toUserMessage(error)).toBe(
    "Cet élément a changé entre-temps. Rechargez la page puis réessayez.",
  );
});
