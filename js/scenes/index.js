// Реестр визуализаций. Чтобы добавить новую — создай модуль с функцией
//   mount(container, params, ui, ctx) -> { dispose() }
// и зарегистрируй его здесь. Модули грузятся лениво, только когда нужны.
const registry = {
  molecule: () => import('./molecule.js'),   // 3D, three.js
  pendulum: () => import('./pendulum.js'),   // 2D, canvas
  truss: () => import('./truss.js'),         // 2D, canvas
};

export async function loadScene(name) {
  const loader = registry[name];
  if (!loader) throw new Error(`неизвестная сцена «${name}»`);
  return loader();
}
