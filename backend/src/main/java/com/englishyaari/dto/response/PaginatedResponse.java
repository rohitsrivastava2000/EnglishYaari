package com.englishyaari.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaginatedResponse<T> {
    
    private String status;
    private List<T> data;
    private PaginationInfo pagination;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaginationInfo {
        private long totalItems;
        private int totalPages;
        private int currentPage;
        private int pageSize;
        private boolean hasNextPage;
        private boolean hasPreviousPage;
    }
    
    public static <T> PaginatedResponse<T> of(List<T> data, int page, int size, long totalElements) {
        int totalPages = (int) Math.ceil((double) totalElements / size);
        
        return PaginatedResponse.<T>builder()
                .status("success")
                .data(data)
                .pagination(PaginationInfo.builder()
                        .totalItems(totalElements)
                        .totalPages(totalPages)
                        .currentPage(page)
                        .pageSize(size)
                        .hasNextPage(page < totalPages - 1)
                        .hasPreviousPage(page > 0)
                        .build())
                .build();
    }
}
