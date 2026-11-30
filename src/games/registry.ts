import { touchOnly } from '../kit/device'
import type { GameDef } from '../kit/types'
import flashRead from './flash-read'
import lightsOut from './lights-out'
import numberNinja from './number-ninja'
import pairRush from './pair-rush'
import sequenceEcho from './sequence-echo'
import stroopClash from './stroop-clash'
import typeDefender from './type-defender'
import wordCatch from './word-catch'
import shapeSpin from './shape-spin'
import whatNext from './what-next'
import oddOne from './odd-one'
import blindMap from './blind-map'
import towerStack from './tower-stack'
import gridGlow from './grid-glow'
import molePop from './mole-pop'
import anagramRace from './anagram-race'
import simonSays from './simon-says'
import howMany from './how-many'
import sentenceBuilder from './sentence-builder'
import letterPop from './letter-pop'
import mazeDash from './maze-dash'
import mirrorMatch from './mirror-match'
import capitalMatch from './capital-match'
import rhythmCopy from './rhythm-copy'
import feedMonster from './feed-monster'
import animalSounds from './animal-sounds'
import colorSort from './color-sort'
import rhymeTime from './rhyme-time'
import countryMap from './country-map'
import clockCatch from './clock-catch'
import ukMap from './uk-map'
import busyBees from './busy-bees'
import continentSort from './continent-sort'
import flagFriends from './flag-friends'
import riverMountain from './river-mountain'
import opposites from './opposites'
import evenOdd from './even-odd'
import wordFamilies from './word-families'
import numberLine from './number-line'
import puppySpots from './puppy-spots'
import storyOrder from './story-order'
import forestFeast from './forest-feast'
import hedgehogPost from './hedgehog-post'
import shadowMatch from './shadow-match'
import lilyPads from './lily-pads'
import balloonPop from './balloon-pop'
import pegasusPost from './pegasus-post'
import rainbowMix from './rainbow-mix'
import acornShop from './acorn-shop'
import bridgeBuilder from './bridge-builder'
import fireflyNight from './firefly-night'
import feedMonsterLive from './feed-monster-live'
import acornShopLive from './acorn-shop-live'

// One line per game. New games go at the end.
export const games: GameDef[] = [sequenceEcho, lightsOut, wordCatch, stroopClash, numberNinja, flashRead, pairRush, typeDefender,
  shapeSpin, whatNext, oddOne, blindMap, towerStack,
  gridGlow, molePop, anagramRace, simonSays, howMany, sentenceBuilder, letterPop, mazeDash, mirrorMatch, capitalMatch,
  rhythmCopy, feedMonster, colorSort, animalSounds, rhymeTime, clockCatch, countryMap, ukMap, busyBees, continentSort, flagFriends, riverMountain, opposites, evenOdd, wordFamilies, numberLine, puppySpots, storyOrder, forestFeast, hedgehogPost, shadowMatch, lilyPads, balloonPop, pegasusPost, rainbowMix, acornShop, bridgeBuilder, fireflyNight, feedMonsterLive, acornShopLive]

export const gameById = (id: string) => games.find((g) => g.meta.id === id)

/** The games this device can play: games played with a keyboard are left out on phones and tablets, and test versions everywhere. */
export function shownGames(list: GameDef[] = games, touch = touchOnly()) {
  return list.filter((g) => !g.meta.preview && !(touch && g.meta.keyboard))
}
