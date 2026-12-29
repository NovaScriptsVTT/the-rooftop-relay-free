const ID = "the-rooftop-relay-free";
let busy = false;

// Everything this module makes carries a flag, so a second click finds it instead of making a copy.
const made = (collection) => collection.find((doc) => doc.getFlag(ID, "made"));
const load = (file) => foundry.utils.fetchJsonWithTimeout(foundry.utils.getRoute(`modules/${ID}/data/${file}.json`));

async function addMap() {
  if (busy || !game.user.isGM) return;
  busy = true;
  try {
    const flags = { [ID]: { made: true } };
    const journal = made(game.journal) ?? await foundry.documents.JournalEntry.create({ ...await load("guide"), flags });
    const scene = made(game.scenes) ?? await foundry.documents.Scene.create({ ...await load("scene"), journal: journal.id, flags });
    // The guide may be new while the scene is old, so point the scene's notes at it again.
    if (scene.journal?.id !== journal.id) await scene.update({ journal: journal.id });
    // In a world without scenes, Foundry opens the new one by itself.
    if (!scene.isView) await scene.view();
    journal.sheet.render(true);
  } catch (err) {
    console.error(`${ID} |`, err);
    ui.notifications.error(`The Rooftop Relay: ${err.message}`);
  } finally {
    busy = false;
  }
}

Hooks.on("renderSceneDirectory", (app, element) => {
  if (!game.user.isGM || element.querySelector(`.${ID}`)) return;
  const row = document.createElement("div");
  row.className = `header-actions action-buttons flexrow ${ID}`;
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = '<i class="fa-solid fa-person-running" inert></i> <span>Add The Rooftop Relay</span>';
  button.dataset.tooltip = "Adds the rooftop map and its guide, or opens them if you already have them";
  button.addEventListener("click", addMap);
  row.append(button);
  element.querySelector(".directory-header .header-actions")?.after(row);
});
