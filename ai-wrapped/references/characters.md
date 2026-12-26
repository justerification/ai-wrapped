# Drawing characters

`node SKILL/scripts/studio.mjs cast ME/page ME/cast.png` shows all of them with their names. Draw new ones in `ME/page/my-cast.js`. Never change `cast.js`.

```js
draw('teapot', 101, () =>
  leg(118,250,104,286,-1) + leg(184,250,200,286,1) +            // behind the body, so first
  S('80,120 210,114 232,190 200,250 98,254 62,196', K.sky) +    // a closed shape: points, then a colour
  L('224,150 270,120 280,140') +                                // an open line
  eye(120,170,18) + eye(180,167,18) + smile(150,212));
```

- The box is 300 by 300. Feet stand at about y = 285. Leave some room at the top.
- Later things cover earlier ones. Legs and arms first, then the body, then the face.
- `S(points, colour, roundness)`: roundness .17 is soft, .08 is boxy. Six to twelve points are enough. The pen adds the wobble, so do not add your own.
- `L(points, thickness)`: 1 is full, .7 is for small details.
- `eye(x, y, size, lookX, lookY)`, `shut(x, y)` for a closed eye, `smile(x, y, width, depth)`, `dot(x, y, size)`, `leg(x, y, footX, footY, direction)`.
- The number after the name is the wobble. Give each character its own.
- Colours come from `K`: `sun clay rose leaf sky grape stone paper dark`. Do not write other colours in, or the character will not follow the set they picked. Do not use the colour of the card it stands on for the whole body.

Draw the thing itself with a face and legs: a loaf for a baker's price list, a boot for a walking plan. One idea, big enough to read at the size of a stamp. Two or three details at most.

Do not draw a company's logo or mascot, or a real person. Look at the cast sheet after every new one: check that the eyes sit on the body, and that nothing is cut off at the edge.
