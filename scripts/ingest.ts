import { runIngestionPipeline } from '../src/ingestion/pipeline.js'

runIngestionPipeline().catch((err) => {
  console.error(err)
  process.exitCode = 1
})

