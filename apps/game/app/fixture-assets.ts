import {assetRegistry,validateModel,type AssetManifest} from '@room/schemas'
import {appPath} from './app-path'
export async function readRegistry(url='/fixtures/manifest.json',baseURL='/'){
 const response=await fetch(appPath(baseURL,url))
 if(!response.ok)throw Error('Asset registry HTTP '+response.status)
 return assetRegistry.parse(await response.json())
}
export async function readModel(asset:AssetManifest,baseURL='/'){
 const response=await fetch(appPath(baseURL,asset.model))
 if(!response.ok)throw Error(asset.id+' HTTP '+response.status)
 const bytes=await response.arrayBuffer()
 await validateModel(asset,bytes)
 return new Uint8Array(bytes)
}
