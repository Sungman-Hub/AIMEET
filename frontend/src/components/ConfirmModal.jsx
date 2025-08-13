const ConfirmModal = function ({
  check,
  message,
  handleConfirm,
  setOpenConfirm,
}) {
  return (
    <>
      {/* 확인 모달 */}
      <div
        className="fixed inset-0 z-[1000] flex items-center justify-center"
        role="dialog"
        aria-modal="true"
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-gray-500/75"
          onClick={() => setOpenConfirm(false)}
          aria-hidden="true"
        />
        {/* Modal */}
        <div className="relative bg-white rounded-xl overflow-hidden shadow-xl w-full max-w-lg mx-4">
          <div className="px-5 py-6">
            <div className="sm:flex sm:items-start">
              <div className="mx-auto sm:mx-0 flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <svg
                  className="h-6 w-6 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 9v2m0 4h.01M4.93 19h14.14c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.2 16c-.77 1.33-.2 3 1.73 3z"
                  />
                </svg>
              </div>
              <div className="mt-4 sm:mt-0 sm:ml-4 sm:text-left text-center">
                <h3 className="text-lg leading-6 font-bold text-gray-900">
                  확인 메시지
                </h3>
                <p className="mt-2 text-sm text-gray-600 whitespace-pre-line">
                  {message}
                </p>
              </div>
            </div>
          </div>
          {check ? (
            <div className="bg-gray-50 px-5 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-2">
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full sm:w-auto inline-flex justify-center rounded-md px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                확인
              </button>
              <button
                type="button"
                onClick={() => setOpenConfirm(false)}
                className="w-full sm:w-auto inline-flex justify-center rounded-md px-4 py-2 text-sm font-semibold border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                취소
              </button>
            </div>
          ) : (
            <div className="bg-gray-50 px-5 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-2">
              <button
                type="button"
                onClick={() => setOpenConfirm(false)}
                className="w-full sm:w-auto inline-flex justify-center rounded-md px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                확인
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ConfirmModal;
