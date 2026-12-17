import { closeMongo, connectMongo } from '../server/mongo.js';

for(let attempt=1;attempt<=30;attempt+=1){
  try{
    await connectMongo();
    console.log('MongoDB is ready.');
    await closeMongo();
    process.exit(0);
  }catch(error){
    await closeMongo().catch(()=>{});
    if(attempt===30)throw error;
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
}
