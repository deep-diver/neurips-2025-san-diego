import test from 'node:test'
import assert from 'node:assert/strict'
import {testSteps} from '../tools/stride-check.mjs'

for(const hz of [30,60,120]){
 test('Planted shoes hold through tight turns, pauses and double support at '+hz+' Hz',()=>{
   const [raw,solved]=testSteps({hz,n:20,quiet:true,radius:.531})
   // Millimetres, on the actual 23 quantised GPU clips. Sample a fixed
   // standing interval of each step while both heel and toe are down.
   assert.ok(solved.curve[0]>=150&&solved.stop[0]>=15)
   assert.ok(solved.curve[1]<4&&solved.curve[1]<raw.curve[1]*.15)
   assert.ok(solved.curve[4]<11&&solved.stop[4]<10)
   assert.ok(solved.walk[1]<1&&solved.walk[4]<8)
   assert.ok(solved.low>0&&solved.high<3&&solved.bad===0)
   assert.ok(solved.open<.5)
 })
}
