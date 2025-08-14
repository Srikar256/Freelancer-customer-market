// frontend/view-functions/getProjectDetails.ts
import { client } from "../utils/aptosClient";
import { MODULE_ADDRESS } from "../constants";

export const getProjectDetails = async (clientAddress: string) => {
  try {
    const resourceType = `${MODULE_ADDRESS}::marketplace::ProjectStore`;
    const resource = await client.getAccountResource(clientAddress, resourceType);
    return resource.data.project;
  } catch (err) {
    console.error("Error fetching project:", err);
    return null;
  }
};
