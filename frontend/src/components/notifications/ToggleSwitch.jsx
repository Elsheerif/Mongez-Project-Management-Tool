const ToggleSwitch = ({ checked, onChange, disabled, label }) => {
    return (
        <label className={`toggle-switch ${disabled ? "is-disabled" : ""}`}>
            <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                aria-label={label}
                onChange={(e) => onChange(e.target.checked)}
            />
            <span className="toggle-slider"></span>
        </label>
    );
};

export default ToggleSwitch;
