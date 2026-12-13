import { getContainerRuntimeClient, ImageName } from 'testcontainers';

import { DATABASE_IMAGE } from './testcontainers.setup.js';

// Pulls the image once before the files start their containers in parallel: on a cold machine (CI) each file
// would pull it at the same time, and they slow each other down. Does nothing when the image is already there.
export default async function pullImages(): Promise<void> {
  const client = await getContainerRuntimeClient();
  await client.image.pull(ImageName.fromString(DATABASE_IMAGE));
}
