let obj1 = { key: "Vamshi", value: 10 }
let arr = [1,1,2,2,2,2,23, "SomeVal", "NotSomeVal", "AllProdVal"]
let SampleRefe = [{"some" : "Value" , "some1" : "Value1" , "some2" : "Value2" , "some3" : "Value3"}]

console.log(JSON.stringify(obj1))
console.log(typeof(SampleRefe))
console.log(typeof (arr))
console.log(Array.isArray(obj1))
console.log(Array.isArray(arr))