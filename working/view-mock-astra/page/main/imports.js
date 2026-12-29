import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { makeGeometricBatting } from "./geom/batting.mjs";
import { builtMaterial, GLOWS, holdValues, LIGHT_TEXT, lightBuiltIn, makeParkLight, paintAhead, skinBoxes, skinNumber, skinPicture } from "./park/light.mjs";
import { originalPark } from "./park/original.mjs";
import { makeShelf, PARKS, placeOf, TODAY } from "./park/parks.mjs";
import { figure, groupOf } from "./park/people.mjs";
import { BATS, CHOICES, DEFAULT_LOOK, SAVED_NUMBER, SAVE_KEY, SAVE_VERSION, SLIDERS, atPlate, fromText, makeRunnerFigure, makeSwingFigure, nameOf, numberOf, onBases, readSave, toText, withSize } from "./player/player.mjs";
