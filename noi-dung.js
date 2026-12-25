/* CHỈNH CHỮ VÀ THỜI GIAN Ở ĐÂY (mở bằng Notepad, sửa phần trong dấu nháy, lưu lại) */
window.NOI_DUNG = {
  startTitle: 'Hãy đặt ngôi sao lên đỉnh cây',
  startHint: 'Giữ và kéo ngôi sao tới ngọn cây thông',
  emptyHint: 'Tải ảnh lên, mỗi ảnh sẽ thành một món trang trí trên cây',
  hintMouse: 'Kéo để xoay cây, cuộn chuột để phóng to, bấm món đồ để xem ảnh',
  hintTouch: 'Vuốt để xoay cây, chụm hai ngón để phóng to, chạm món đồ để xem ảnh',
  endTitle: 'Giáng sinh an lành',   // chỉ hiện khi không dùng lời cảm ơn

  // Lời cảm ơn gõ dần bên cạnh cây. Muốn bỏ thì ghi: letter: null
  letter: {
    // chùm ba ảnh xòe, theo thứ tự trái, giữa, phải. src: ảnh mở to, thumb: ảnh nhỏ trên thẻ (không có thì dùng src)
    fan: [
      { name: 'Thư từ Phoenix', src: 'images/thu-phoenix.jpg', thumb: 'images/thu-phoenix-nho.jpg' },
      { name: 'AI in Action', src: 'images/ai-in-action.jpg' },
      { name: 'Chứng nhận', src: 'images/chung-nhan.jpg' }
    ],
    photo: 'images/hoang-cuong.jpg',    // ảnh cá nhân bên phải bài viết, bỏ thì ghi ''
    head: 'Thank you, AI20K',
    sub: 'Nguyễn Hoàng Cường, Ambassador, First Gen',
    body: 'Cảm ơn chương trình đã mang đến cho em những trải nghiệm mà nếu nói bằng lời thì không thể nào kể hết được <3. Khoảng thời gian 12 tuần đối với em không quá ngắn, cũng không quá dài, nhưng đủ để em thấy đây là một trải nghiệm vô cùng quý giá. Nơi đây, em đã được kết nối với rất nhiều bạn bè, gặp gỡ những người cùng đam mê để học tập và phát triển cùng nhau. Sắp tới là Giáng sinh, em đã viết điều ước của mình gửi Santa: món quà mà em mong muốn nhất là cộng đồng AI20K sẽ ngày một lớn mạnh và đóng góp được vào quá trình đổi mới của đất nước Việt Nam.',
    end: 'Merry Christmas!'
  },
  // biểu tượng hai logo, nằm phía trên ảnh cá nhân
  badge: { src: 'images/vinuni-vinfast.png', text: 'VinUni & VinFast' },

  // Làng bánh gừng quanh cây. nguoi: số người bánh quy (0 tới 60), bat: false để tắt cả làng
  lang: { bat: true, nguoi: 30 },

  noel: 'Ho ho ho! Giáng sinh vui vẻ!',   // ông già Noel nói khi được bấm vào

  typeMs: 24,       // tốc độ gõ, số càng nhỏ càng nhanh

  moiAnh: 5,        // số giây cho MỖI ảnh, ảnh nào cũng bằng nhau: khoảng 2 giây chuyển động, còn lại đứng yên để ngắm
  flyMs: 1100,      // quà bay lên cây (bay song song với ảnh kế tiếp nên không cộng thêm giờ)
  volume: 0.6
};
