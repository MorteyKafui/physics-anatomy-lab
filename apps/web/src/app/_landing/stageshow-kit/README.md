# Stageshow kit (vendored)

The React kit from the stageshow skill (benjitaylor/skills, MIT: see `LICENSE`), used by the
landing page's product demos. Copied unchanged except:

- the frames and parts the landing does not use were left out (phones, iOS, messages, charts,
  code, brand marks and their artwork, most controls, parts and motions, and the barrel files
  that pulled them in);
- every file starts with `// @ts-nocheck`, because the kit is written for a looser tsconfig than
  ours (`noUncheckedIndexedAccess`).

Import parts from their own files (`./stageshow-kit/stage`, `./stageshow-kit/motion/Roll`), never
a barrel. Our look is set through the stage's `tokens`, pointing at `packages/ui`: square corners
and our colours. To update, copy the skill's `kit/` again and repeat the two steps above.
