export type CapacityInputs={people:number;days:number;minutes:number;hourlyCost:number;subscription:number};
export function estimateCapacity(input:CapacityInputs){
 const{people,days,minutes,hourlyCost,subscription}=input;
 const valid=[people,days,minutes,hourlyCost,subscription].every(Number.isFinite)&&people>=1&&people<=100&&days>=1&&days<=31&&minutes>=0&&minutes<=120&&hourlyCost>0&&hourlyCost<=500&&subscription>=0;
 if(!valid)return {valid:false,hours:0,timeValue:0,breakEvenHours:0,breakEvenMinutesPerPersonDay:0};
 const hours=people*days*minutes/60;
 return {valid:true,hours,timeValue:hours*hourlyCost,breakEvenHours:subscription/hourlyCost,breakEvenMinutesPerPersonDay:subscription/hourlyCost*60/(people*days)};
}
