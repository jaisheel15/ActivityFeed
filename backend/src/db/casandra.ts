import cassandra from "cassandra-driver"

const client = new cassandra.Client({
    contactPoints: ['localhost:9042'],
    localDataCenter: 'datacenter1',
    keyspace: 'activity_feed',
    // Cassandra retries failed queries automatically
    // These settings control how aggressively
    policies: {
      retry: new cassandra.policies.retry.RetryPolicy()
    }
  })

export async function connectDB(): Promise<void>{
    try{
        await client.connect();
        console.log("Connected to Cassandra");
    }
    catch(err){
        console.error("Error connecting to Cassandra:", err);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait for 5 seconds before retrying
        await connectDB(); // Retry connection
    }

}
export default client;