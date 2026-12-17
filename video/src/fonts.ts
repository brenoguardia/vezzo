import { continueRender, delayRender, staticFile } from "remotion";

const handle = delayRender("Carregando a fonte Manrope");
Promise.all(
  [
    ["600", "fonts/Manrope-600.ttf"],
    ["800", "fonts/Manrope-800.ttf"],
  ].map(async ([weight, file]) => {
    const face = new FontFace("Manrope", `url(${staticFile(file)})`, { weight });
    await face.load();
    document.fonts.add(face);
  }),
).then(() => continueRender(handle));
