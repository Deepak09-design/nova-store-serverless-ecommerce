
const {
  EventBridgeClient,
  PutEventsCommand,
} = require("@aws-sdk/client-eventbridge");

const eventBridge = new EventBridgeClient({
  region: process.env.AWS_REGION || "us-east-1",
});

async function publishCartEvent(eventName, detail) {
  const eventBusName = process.env.EVENT_BUS_NAME;

  if (!eventBusName) {
    console.warn("EVENT_BUS_NAME is not configured; event not published");
    return false;
  }

  const result = await eventBridge.send(
    new PutEventsCommand({
      Entries: [
        {
          EventBusName: eventBusName,
          Source: "nova.store.cart",
          DetailType: eventName,
          Time: new Date(),
          Detail: JSON.stringify(detail),
        },
      ],
    })
  );

  if (result.FailedEntryCount > 0) {
    throw new Error("Failed to publish cart event to EventBridge");
  }

  return true;
}

module.exports = { publishCartEvent };
