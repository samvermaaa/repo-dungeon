# Repo Dungeon

**Turns your codebase into a playable pixel-art dungeon.** Folders are rooms, big files are monsters, and the biggest file is the boss.

![A small knight fights purple beetles named after files in three.js, then its boss: MeshletDrawingPipeline.js, 6,719 lines](docs/pictures/play.gif)

```
npx github:samvermaaa/repo-dungeon
```

Run it inside any project and your browser opens. It needs [Node.js](https://nodejs.org) 20.6 or newer, and Git. The first start takes a little longer.

**[Play the demo in your browser](https://samvermaaa.github.io/repo-dungeon/)**, with nothing to install. It uses this repo's own code.

## How code becomes a world

| In your project | In the game |
|---|---|
| A folder | A room. Imports and subfolders decide where the doors lead |
| The biggest files in it | **Beetles.** Their health is the file's line count |
| The longest functions | **Centipedes.** Each hit cuts a piece off |
| An error that is caught and ignored | A **mimic**, which looks like a treasure chest until you open it |
| `TODO` and `FIXME` notes | Friendly white **wisps** to collect |
| Test files | A safe **village**. More tests give you more hearts |
| The biggest file of all | The **boss**, with attacks named after its longest functions. With git history, files that change a lot count for more |

Monsters are measured against your own project, so tidy code still has something to fight. A big file isn't always a bad file, and the game never says it is.

## What you get for winning

- **A picture to share**, with a switch that hides the names if your code is private.
- **A real to-do list** of everything you met, with files and line numbers.
- **Statues.** Shrink a file or function to half its size, and next time its monster is a statue.

![Result picture: the boss of three.js, MeshletDrawingPipeline.js, 6,719 lines, beaten](docs/pictures/result.png)

*Three.js, beaten by the robot that tests this game.*

## Keys

| Key | Does |
|---|---|
| Arrows or WASD | Walk |
| Space | Swing your sword, open chests |
| Shift | Roll through an attack |
| M | Map |
| N | Sound on or off |
| P | Pause |

Touch a glowing stone to commit. That saves your place and fills your hearts. If you lose them all, you're reverted to your last commit.

## Your code stays yours

- It only reads your project. It never changes, runs or deletes anything in it.
- Nothing leaves your computer. There's no account, no AI and no key.
- It opens only code files, `.gitignore` and `package.json`, never files such as `.env`.
- The game runs on `127.0.0.1`, which only your computer can reach.
- Progress is saved in `.repo-dungeon` in your home folder, not in the project.

## Options

```
repo-dungeon [folder]   play a project (the folder you are in, if you name none)
repo-dungeon --demo     play the game's own code

--port <number>   use this port (otherwise 5110, or the next free one)
--no-open         do not open the browser
```

## Good to know

- JavaScript, TypeScript and Python get everything. Other languages get beetles, wisps and a boss.
- A run has at most 12 rooms plus the boss. In a big project, each win moves on to other rooms.
- It needs at least 3 code files, a keyboard, and a browser with WebGL 2.
- three.js, with 1,242 files, takes about 4 seconds to read on a laptop.

## How it's made

The rooms are 3D models drawn at 480 × 270 pixels, with outlines and a small set of colours, so they look like pixel art. The models are made by the Python scripts in `art/`, which run in Blender. You don't need Blender to play. The sounds are made in code as you play.

The rules of the game have no browser code in them, so the tests include robots that press the keys and play whole runs.

```
git clone https://github.com/samvermaaa/repo-dungeon
cd repo-dungeon
npm install
npm test
npm start -- path/to/a/project
```

`vendor/three/` holds the two files of three.js 0.188.0 that the game uses, so `npx` doesn't have to fetch all of it.

Made with [three.js](https://threejs.org) and [Babel's parser](https://babeljs.io/docs/babel-parser).

## License

[MIT](LICENSE). three.js comes with [its own MIT license](vendor/three/LICENSE).
