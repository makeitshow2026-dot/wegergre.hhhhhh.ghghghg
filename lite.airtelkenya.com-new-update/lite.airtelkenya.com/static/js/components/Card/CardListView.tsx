import React from "react";
import { ReactNode, useMemo, useCallback } from "react";
import { Skeleton } from "../SkeletonCard";
import { extractValByPaths, handleImgError } from "../../features/PayBillV2/helpers/PayBillHelper";
import Icon from "../Icon";

interface IStyles {
  card?: string;
  header?: string;
  row?: string;
  rowText?: string;
  rowIcn?: string;
  rowContainer?: string;
  headerButton?: string;
  cardHeader?: string;
}


interface IPropsCard {

  handleClick?: (item: any) => void;
  isRowClcikable: boolean;
  headerText?: string;
  data?: any;
  isLoading?: boolean;
  onCardHeaderClick?: () => void;
  buttonContent?: string;
  labelKey?: string;
  children?: ReactNode;
  icnLabel?: string;
  styles?: IStyles;
}

const CardListView = ({
  handleClick,
  isRowClcikable,
  headerText,
  data,
  isLoading,
  onCardHeaderClick,
  buttonContent,
  labelKey = "name",
  icnLabel = 'icn',
  children,
  styles = {},
}: IPropsCard) => {
  const {
    card,
    header,
    row,
    rowText,
    rowIcn,
    rowContainer,
    headerButton,
    cardHeader,
  } = styles;

  const handleRowClick = useCallback(
    (item: any) => {
      if (isRowClcikable && handleClick) {
        handleClick(item);
      }
    },
    [handleClick, isRowClcikable]
  );

  const cardClassName = useMemo(
    () => card ?? "card bg-secondaryBackgroundColor rounded-[5px] shadow-[0px_3px_12px_#00000010] w-full p-20 text-textColorPrimary",
    [card]
  );
  const cardHeaderClassName = useMemo(
    () => cardHeader ?? "card-header flex flex-row justify-between items-baseline",
    [cardHeader]
  );
  const rowContainerClassName = useMemo(() => rowContainer ?? "flex flex-col gap-10", [rowContainer]);


  const getImgIcn = (item: any) => {
    return item?.[icnLabel] ?? extractValByPaths(item, icnLabel) ?? ''
  }

  return (
    <div className={cardClassName}>
      <div className={cardHeaderClassName}>
        {headerText && <div className={header ?? "text-[16px] font-bold pb-20"}>{headerText}</div>}
        {buttonContent && (
          <button tabIndex={0} className={headerButton ?? "text-[#3581F2]"} onClick={onCardHeaderClick}>
            {buttonContent}
          </button>
        )}
      </div>
      <div className={rowContainerClassName}>
        {isLoading ? (
          <Skeleton getskeletonFormList={true} noOfCard={2} />
        ) : (
          children ??
          data?.map((item: any, index: number) => {
            return <button
              tabIndex={0}
              key={`card_list_view_${item?.[labelKey]}`}
              className={`${row ?? "flex gap-5 flex-row justify-between items-center"} opacity-${item?.isDisable ? 50 : ""}`}
              onClick={() => !item.isDisable && handleRowClick(item)}
            >
              <div className="flex gap-10 flex-row items-center">
                <img
                  src={getImgIcn(item)}
                  alt=""
                  className={rowIcn ?? "text-right text-textColorPrimary h-20 w-20"}
                  onError={handleImgError}
                />

                <div className={rowText ?? "text-[14px]"}>{item?.[labelKey]}</div>
              </div>
              {isRowClcikable && <Icon name="forward_black_icn" darkModeIcnName="chev_frwd" width={12} height={16} className="text-right text-textColorPrimary" />}
            </button>
          })
        )}
      </div>
    </div >
  );
};

export default React.memo(CardListView);