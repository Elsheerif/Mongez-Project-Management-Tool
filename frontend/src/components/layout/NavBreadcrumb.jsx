import React from "react";
import { useLocaleDirection } from "../../hooks/useLocaleDirection";

const NavBreadcrumb = ({path=[]}) => {
  const { isRTL } = useLocaleDirection();

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden whitespace-nowrap text-[13px] text-slate-400" dir={isRTL ? "rtl" : "ltr"}>
        {path.map((i, ind)=>{
          return (
            <React.Fragment key={`${i.name}-${ind}`}>
              <span className={`truncate ${ind === path.length - 1 ? "max-w-[42vw] sm:max-w-none" : "hidden sm:inline"} ${i.color}`}>{i.name}</span>
              {ind != path.length - 1 && <i className={`hidden fa-solid ${isRTL ? "fa-chevron-left" : "fa-chevron-right"} text-[9px] text-slate-300 sm:inline`} />}
            </React.Fragment>
            
          );

        })}
      </nav>
  );
};

export default NavBreadcrumb;
