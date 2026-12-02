"use strict";
const film = document.querySelector("#film");
const video = film.querySelector("video");
document.querySelector("[data-film]").addEventListener("click", event => {
  if (typeof film.showModal !== "function") return;
  event.preventDefault();
  film.showModal();
  video.play().catch(() => { /* Native controls remain available. */ });
});
document.querySelector("#close-film").addEventListener("click", () => film.close());
film.addEventListener("close", () => video.pause());
film.addEventListener("click", event => {
  if (event.target !== film) return;
  const bounds = film.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) film.close();
});
