import mongezAIMark from "../../assets/MongezAILogo.svg";

const MongezAIIcon = ({ className = "", alt = "", ...props }) => {
  return (
    <img
      src={mongezAIMark}
      alt={alt}
      className={`inline-block h-[2em] w-[2em] object-contain align-middle ${className}`.trim()}
      {...props}
    />
  );
};

export default MongezAIIcon;
