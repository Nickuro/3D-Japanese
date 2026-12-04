import {shallowRef} from 'vue'

// A command owns immutable before/after snapshots. Preview updates stay outside the stacks.
export function commandHistory<T>(){
  type Command={before:T,after:T}
  const past=shallowRef<Command[]>([]),future=shallowRef<Command[]>([])
  function record(before:T,after:T){
    past.value=[...past.value,{before,after}]
    future.value=[]
  }
  function undo(){
    const command=past.value.at(-1)
    if(!command)return
    past.value=past.value.slice(0,-1)
    future.value=[...future.value,command]
    return command.before
  }
  function redo(){
    const command=future.value.at(-1)
    if(!command)return
    future.value=future.value.slice(0,-1)
    past.value=[...past.value,command]
    return command.after
  }
  return {past,future,record,undo,redo}
}
