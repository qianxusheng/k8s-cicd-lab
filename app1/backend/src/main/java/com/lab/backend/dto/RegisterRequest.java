package com.lab.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Size(max = 50) String username,
        // BCrypt accepts at most 72 bytes. With ASCII only, one character is one byte
        @NotNull @Size(min = 8, max = 72) @Pattern(regexp = "[ -~]*") String password) {
}
