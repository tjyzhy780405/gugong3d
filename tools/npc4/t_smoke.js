const n = window.__npc; await frames(5);
return { err: n.err || null, misses: n.misses ? n.misses.size : -1, actors: n.actors.length, day: n.dayIdx(), clock: n.clock.min.toFixed(1), scene: n.scene() && n.scene().id, cap: n.caption, sel: document.querySelector("select") && document.querySelector("select").value };
