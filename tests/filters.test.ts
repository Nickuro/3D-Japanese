import { expect,it } from 'vitest'
import {layer,mask} from '../packages/physics/src/simulation'
const pairs=[['held','player',false],['held','wall',true],['held','prop',true],['prop','player',true],['player','wall',true],['sensor','prop',true],['sensor','player',false]] as const
it.each(pairs)('filters %s and %s', (a,b,expected)=>expect(!!((layer[a]&mask[b])&&(layer[b]&mask[a]))).toBe(expected))
