// import { useNavigate } from "react-router-dom";
// import enterIcon from "@/assets/icon/enter_icon.svg";

// /**
//  * 팀 미니 카드 (200×200)
//  * @param {Object}   props
//  * @param {Object}   props.team           팀 전체 객체
//  * @param {boolean}  [props.isSelected]   선택 여부
//  * @param {Function} [props.onCardClick]  클릭 시 실행할 콜백(선택)
//  */
// const TeamBox = ({ team, isSelected, onCardClick }) => {
//   const navigate = useNavigate();

//   const { teamId, profileImage, name, category } = team;

//   const handleClick = () =>
//     onCardClick ? onCardClick(team) : navigate(`/teams/${teamId}`);

//   // 우상단 아이콘 클릭 → 상세 페이지로 이동 (카드 클릭과 분리)
//   const goDetail = (e) => {
//     e.stopPropagation();
//     navigate(`/teams/${teamId}`);
//   };

//   // 하이픈/언더바/대소문자 섞여 와도 안전하게 매핑
//   const normalized = (category || "").replaceAll("-", "_").toUpperCase();

//   // 뱃지 스타일 매핑
//   const categoryStyle = {
//     BUSINESS: "bg-indigo-100 text-indigo-700",
//     HOBBY: "bg-green-100 text-green-700",
//     SOCIAL: "bg-yellow-100 text-yellow-700",
//     SELF_DEV: "bg-pink-100 text-pink-700",
//   };

//   const categoryLabel = {
//     BUSINESS: "비즈니스",
//     HOBBY: "취미",
//     SOCIAL: "소셜",
//     SELF_DEV: "자기개발",
//   };

//   return (
//     <div
//       onClick={handleClick}
//       className={`flex flex-col items-center justify-center w-[198px] h-[250px] bg-white cursor-pointer rounded-xl transition-all duration-200 my-1
//         ${isSelected ? "ring-2 ring-teamColor shadow-lg" : "hover:ring-1 hover:ring-gray-300"}`}
//     >
//       {/* 이미지 래퍼: 우상단 상세 아이콘 겹치기 */}
//       <div className="relative">
//         <img
//           src={profileImage}
//           alt="team"
//           className="w-[180px] h-[180px] object-cover border border-gray rounded-lg"
//         />
//         <button
//           onClick={goDetail}
//           className="absolute top-2 right-2 p-1 rounded-full bg-black/40 hover:bg-black/75 transition-colors"
//           aria-label="팀 상세 페이지로 이동"
//         >
//           <img
//             src={enterIcon}
//             alt="팀 상세 페이지로 이동"
//             className="w-5 h-5 object-contain"
//           />
//         </button>
//       </div>

//       <p className="mt-2 text-sm font-semibold">{name}</p>
//       <span
//         className={`mt-1 px-2 py-0.5 text-xs rounded-full ${
//           categoryStyle[normalized] || "bg-gray-100 text-gray-700"
//         }`}
//       >
//         #{categoryLabel[normalized] || category}
//       </span>
//     </div>
//   );
// };

// export default TeamBox;

// src/components/TeamBoxCard.jsx
import { useNavigate } from "react-router-dom";

// 상세 아이콘 (상대경로)
import enterIcon from "../assets/icon/enter_icon.svg";

/**
 * 팀 미니 카드 (200×250)
 * @param {Object}   props
 * @param {Object}   props.team
 * @param {boolean}  [props.isSelected]
 * @param {number}   [props.scale]       중앙 확대(0.9~1.0)
 * @param {boolean}  [props.visible]     화면 진입 시 페이드 인
 * @param {Function} [props.onCardClick]
 */
const TeamBoxCard = ({
  team,
  isSelected,
  scale = 1,
  visible = true,
  onCardClick,
}) => {
  const navigate = useNavigate();
  const { teamId, profileImage, name, category } = team;

  // 카드 전체 클릭 → onCardClick이 있으면 그걸 호출, 없으면 상세 페이지 이동
  const handleClick = () =>
    onCardClick ? onCardClick(team) : navigate(`/teams/${teamId}`);

  // 우상단 아이콘 클릭 → 상세 페이지 이동 (카드 클릭과 분리)
  const goDetail = (e) => {
    e.stopPropagation();
    navigate(`/teams/${teamId}`);
  };

  // 카테고리 표기
  const normalized = (category || "").replaceAll("-", "_").toUpperCase();
  const categoryStyle = {
    BUSINESS: "bg-indigo-100 text-indigo-700",
    HOBBY: "bg-green-100 text-green-700",
    SOCIAL: "bg-yellow-100 text-yellow-700",
    SELF_DEV: "bg-pink-100 text-pink-700",
  };
  const categoryLabel = {
    BUSINESS: "비즈니스",
    HOBBY: "취미",
    SOCIAL: "소셜",
    SELF_DEV: "자기개발",
  };

  return (
    <div
      onClick={handleClick}
      className={`flex flex-col items-center justify-center w-[198px] h-[250px] bg-white cursor-pointer rounded-xl
                  my-1 will-change-transform
                  transition-[transform,box-shadow,opacity] duration-300 ease-out
                  ${
                    isSelected
                      ? "ring-2 ring-teamColor shadow-lg"
                      : "hover:ring-1 hover:ring-gray-300"
                  }`}
      style={{
        // 중앙에 가까울수록 scale(1.0), 가장자리일수록 0.9
        // 선택된 카드는 살짝 위로(translateY -4px)
        transform: `translateY(${isSelected ? -4 : 0}px) scale(${scale})`,
        // 화면에 들어오면 자연스러운 페이드 인
        opacity: visible ? 1 : 0,
      }}
    >
      {/* 이미지 래퍼: 우상단 상세 아이콘 겹치기 */}
      <div className="relative">
        <img
          src={profileImage}
          alt="team"
          className="w-[180px] h-[180px] object-cover border border-gray rounded-lg transition-transform duration-300 ease-out"
          // 선택된 카드 이미지는 아주 살짝 키워서 강조
          style={{ transform: isSelected ? "scale(1.02)" : "scale(1)" }}
        />
        <button
          onClick={goDetail}
          className="absolute top-2 right-2 p-1 rounded-full bg-black/40 hover:bg-black/75 transition-colors"
          aria-label="팀 상세 페이지로 이동"
        >
          <img
            src={enterIcon}
            alt="팀 상세 페이지로 이동"
            className="w-5 h-5 object-contain"
          />
        </button>
      </div>

      <p className="mt-2 text-sm font-semibold">{name}</p>
      <span
        className={`mt-1 px-2 py-0.5 text-xs rounded-full ${
          categoryStyle[normalized] || "bg-gray-100 text-gray-700"
        }`}
      >
        #{categoryLabel[normalized] || category}
      </span>
    </div>
  );
};

export default TeamBoxCard;
