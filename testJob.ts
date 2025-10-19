import { queue } from "./src/server/queue";

async function addTestJob() {
  await queue.add("test-job", {
    videoId: "123",
    fileUrl: "https://example.com/video.mp4",
  });
  console.log("Test job added to queue!");
}

addTestJob();
