import { useAppContext } from "../../pages/AppContext";

const PermissionGate = ({
  flag,
  permission,
  children,
  fallback = null,
}) => {
  const { flags, can } = useAppContext();

  if (flag) {
    return flags?.[flag] ? children : fallback;
  }

  if (permission) {
    const [action, resource] = permission;
    return can(action, resource) ? children : fallback;
  }

  return children;
};

export default PermissionGate;
