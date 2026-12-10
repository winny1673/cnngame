# 《盲點》專案規範

適用於本目錄內的遊戲工作。從 [第一階段 PRD](docs/PRD.md) 開始，劇情以 [分場劇本](docs/劇本.md) 為準，實作依 [遊戲架構](docs/架構.md)。舊試玩版與「盲點第二版」供對照。新決策先更新相關文件，保留使用者的原始證物與實驗。

## 分階段協作

每階段先說明使用的技能、範圍與驗收方式。交付時附入口、實測結果、尚待驗證事項與技能實際影響，等使用者看過同意再進下一階段。只讀取當下相關檔案，避免把整包模型、Base64 或長紀錄貼進聊天。

- 規劃用 game-dev-questline、game-plan。劇情與台詞用 sepia。維持臺灣繁體中文，姓名暫用 XX。
- 實作用 game-implement。場景依工作載入 threejs-fundamentals、threejs-geometry、threejs-materials、threejs-textures、threejs-lighting、threejs-shaders、threejs-postprocessing。外部模型用 threejs-loaders、threejs-asset-pipeline，記錄來源與授權。
- 操作用 threejs-interaction、threejs-animation。只有採用 React 時才用 threejs-react-three-fiber。介面與瀏覽器驗收搭配可用的前端製作、測試技能。
- 審查與試玩用 game-review、game-test，故障用 game-debug，量測效能後用 game-optimize 與 threejs-performance。技能缺失或未執行時如實說明。

## 資料與驗收

使用者負責 Colab 訓練。遊戲讀取匯出結果，禁止在本機啟動模型訓練。開發樣本固定顯示「示範資料」，正式模式缺資料時顯示缺項。每次改動操作都要檢查 Mac 觸控板、鍵盤、Esc 返回與重新取得焦點。以實際執行的瀏覽器、裝置和操作記錄為準。
