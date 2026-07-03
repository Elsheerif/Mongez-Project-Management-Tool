import apiClient from "./apiClient";

export async function getTrashItems(spaceId) {
  const { data } = await apiClient.get("/trash", { params: { spaceId } });
  return data;
}

export async function restoreTrashItem(itemId) {
  const { data } = await apiClient.post(`/trash/${itemId}/restore`);
  return data;
}

export async function purgeTrashItem(itemId) {
  const { data } = await apiClient.delete(`/trash/${itemId}`);
  return data;
}

const trashService = {
  getTrashItems,
  restoreTrashItem,
  purgeTrashItem,
};

export default trashService;
